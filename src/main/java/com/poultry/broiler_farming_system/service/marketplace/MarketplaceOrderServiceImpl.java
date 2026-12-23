// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/marketplace/MarketplaceOrderServiceImpl.java
//
// CHANGES:
//   P0  accept() now passes the order's own id to fitsInBatch, so an offer
//       order is no longer compared against a pool its own quantity was
//       subtracted from. Previously any offer order for more than half the
//       flock was impossible to accept.
//   P0  placeOrder / placeOrderFromOffer / accept now assert the backing batch
//       is still ACTIVE and started (requireSellableBatch). Without this the
//       [40, 50] selling window never closed on the ORDER side.
//   P1  All three take BatchRepository.findByIdForUpdate FIRST, before any
//       sales-post lock. This both serialises the over-sell check and removes
//       the accept/accept deadlock (post A -> post B vs post B -> post A
//       through closeListingsIfSoldOut).
//   P2  The payment screenshot is now stored only AFTER every validation has
//       passed, so a rejected order no longer leaves an orphan file on disk.
// ============================================================================
package com.poultry.broiler_farming_system.service.marketplace;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.poultry.broiler_farming_system.dto.marketplace.BuyerOrderBadgeResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateOfferOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.CreateOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.MarketplaceOrderResponse;
import com.poultry.broiler_farming_system.dto.marketplace.PaymentSlipInput;
import com.poultry.broiler_farming_system.dto.marketplace.PaymentSlipResponse;
import com.poultry.broiler_farming_system.dto.marketplace.RejectOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.SellerOrderBadgeResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BuyRequest;
import com.poultry.broiler_farming_system.entity.BuyRequestOffer;
import com.poultry.broiler_farming_system.entity.MarketplaceOrder;
import com.poultry.broiler_farming_system.entity.MarketplaceOrderPaymentSlip;
import com.poultry.broiler_farming_system.entity.SalesPost;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.UserPaymentMethod;
import com.poultry.broiler_farming_system.entity.enums.DemandStatus;
import com.poultry.broiler_farming_system.entity.enums.OfferStatus;
import com.poultry.broiler_farming_system.entity.enums.OrderStatus;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.BuyRequestOfferRepository;
import com.poultry.broiler_farming_system.repository.BuyRequestRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderPaymentSlipRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.SalesPostRepository;
import com.poultry.broiler_farming_system.repository.UserPaymentMethodRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.batch.BatchCompletionService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import com.poultry.broiler_farming_system.service.storage.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * <h2>Lock ordering -- read before adding a call site</h2>
 *
 * <p>Every method here that can commit birds takes locks in ONE order:
 *
 * <pre>
 *   1. Batch      (BatchRepository.findByIdForUpdate)
 *   2. SalesPost  (SalesPostRepository.findByIdForUpdate)
 * </pre>
 *
 * <p>Reversing that, or skipping step 1, reintroduces a deadlock that used to
 * be reachable from ordinary use: {@link #accept(Long, Long)} locks the post an
 * order came through, then writes every OTHER live post on the same batch via
 * {@code closeListingsIfSoldOut}. Two sellers accepting concurrently on two
 * posts backed by one batch each held the other's next write -- A locked post 1
 * and reached for post 2 while B locked post 2 and reached for post 1. Taking
 * the shared batch row first gives both paths a single common entry point, so
 * the cycle cannot form.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class MarketplaceOrderServiceImpl implements MarketplaceOrderService {

    // 1 viss = 1.63293 kg. Only needed when a post prices per viss but
    // advertises its average weight in kg -- both unit combinations are
    // selectable independently on the sell-post form.
    private static final BigDecimal KG_PER_VISS = new BigDecimal("1.63293");

    // The platform is wholesale/bulk only -- no retail-sized order is
    // accepted through either checkout path. Also enforced upstream in
    // BuyRequestOfferServiceImpl.submitOffer, since an offer's quantity is
    // fixed by the farmer and never editable by the buyer at checkout; this
    // is the defense-in-depth copy for the actual order-creation boundary.
    private static final int MIN_ORDER_QUANTITY = 100;

    // The maximum an order may total, full stop -- not a "go contact the
    // seller instead" redirect. Below this, KPay's own per-transfer cap
    // (PER_TRANSFER_LIMIT) is what forces a large order into several slips
    // rather than one; above this, the order cannot be placed online at all.
    private static final BigDecimal MAX_ORDER_TOTAL = new BigDecimal("5000000");

    // KPay's own limit on a single transfer. An order whose total exceeds
    // this has to be paid in multiple transfers -- buildPaymentSlips uses
    // this to compute how many slip rows an order needs and to reject any
    // single slip that claims more than a single KPay transfer could
    // actually move.
    private static final BigDecimal PER_TRANSFER_LIMIT = new BigDecimal("1000000");

    private final MarketplaceOrderRepository orderRepository;
    private final MarketplaceOrderPaymentSlipRepository paymentSlipRepository;
    private final BuyRequestOfferRepository buyRequestOfferRepository;
    private final BuyRequestOfferService buyRequestOfferService;
    // Only touched by reject() below, to reopen a demand post that an
    // offer-backed order's rejection leaves stranded FULFILLED. See that
    // method for why.
    private final BuyRequestRepository buyRequestRepository;
    private final SalesPostRepository salesPostRepository;
    private final UserRepository userRepository;
    private final UserPaymentMethodRepository userPaymentMethodRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    private final BatchAvailabilityService batchAvailabilityService;
    // Ends the batch's run when this sale takes its last bird -- see the call
    // site in accept() and BatchCompletionService's class javadoc.
    private final BatchCompletionService batchCompletionService;
    // The lock. See this class's lock-ordering note.
    private final BatchRepository batchRepository;
    // Deserializes CreateOrderRequest/CreateOfferOrderRequest.paymentSlipsJson
    // -- see buildPaymentSlips.
    private final ObjectMapper objectMapper;

    @Override
    public MarketplaceOrderResponse placeOrder(Long buyerId, CreateOrderRequest request,
                                               List<MultipartFile> paymentSlipImages) {
        if (request.salesPostId() == null) {
            throw new IllegalArgumentException("salesPostId is required.");
        }
        if (request.quantity() == null || request.quantity() <= 0) {
            throw new IllegalArgumentException("quantity is required and must be greater than zero.");
        }
        if (request.quantity() < MIN_ORDER_QUANTITY) {
            throw new IllegalArgumentException(
                    "Minimum order quantity is " + MIN_ORDER_QUANTITY + " birds.");
        }

        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + buyerId + " was not found."));

        // Unlocked peek, purely to learn which batch backs this post. The
        // post -> batch association never changes after creation, so reading it
        // without a lock cannot go stale; the authoritative, locked read of the
        // post happens below.
        SalesPost peek = salesPostRepository.findById(request.salesPostId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Sales post " + request.salesPostId() + " was not found."));

        // LOCK 1 -- the batch. Taken first, always. See the class javadoc.
        Batch lockedBatch = lockBatchOf(peek.getBatch());

        // LOCK 2 -- the post, so two buyers ordering the last few birds at the
        // same instant can't both pass the stock check below.
        SalesPost post = salesPostRepository.findByIdForUpdate(request.salesPostId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Sales post " + request.salesPostId() + " was not found."));

        if (post.getCreator().getId().equals(buyerId)) {
            throw new InvalidRequestStateException("You cannot order from your own sell post.");
        }
        if (post.getStatus() != PostStatus.APPROVED) {
            throw new InvalidRequestStateException("This sell post is not available for ordering.");
        }

        // The upper end of the selling window, which this route never enforced.
        // A post on a batch completed at day 50 stayed APPROVED with stock on
        // it, so orders kept arriving against a run that was already over.
        // Legacy posts with no batch at all are left alone -- there is nothing
        // to check, and refusing them would break rows that predate the link.
        if (lockedBatch != null) {
            batchAvailabilityService.requireSellableBatch(lockedBatch);
        }

        // Available = the STRICTER of what's left on the post's own counter
        // and what the batch physically still has to deliver
        // (BatchAvailabilityService.deliverableCount). The post's own counter
        // only ever moves when an order against THIS post is accepted (see
        // accept() below) -- a farm-gate sale or mortality shrinks the
        // batch's real stock without ever touching it, so trusting the post
        // alone would let a buyer submit an order for birds that no longer
        // exist. accept() re-checks the same pair authoritatively under lock;
        // this is the earlier, advisory half that saves a doomed order from
        // being submitted at all. A null quantity means a legacy post with no
        // stock tracking; those are still orderable, capped only by the
        // batch (if any) rather than left entirely unchecked.
        Integer remaining = post.getQuantity();
        if (lockedBatch != null) {
            int deliverable = batchAvailabilityService.deliverableCount(lockedBatch);
            remaining = remaining == null ? deliverable : Math.min(remaining, deliverable);
        }
        if (remaining != null && request.quantity() > remaining) {
            throw new InvalidRequestStateException(
                    "Only " + remaining + " bird(s) are left on this post; you asked for " + request.quantity() + ".");
        }

        PriceUnit priceUnit = post.getPriceUnit() != null ? post.getPriceUnit() : PriceUnit.PER_VISS;
        WeightUnit weightUnit = post.getWeightUnit() != null ? post.getWeightUnit() : WeightUnit.VISS;
        if (post.getPrice() == null) {
            throw new InvalidRequestStateException("This sell post has no price, so an order total cannot be computed.");
        }
        BigDecimal total = MarketplacePricing.computeTotal(post.getPrice(), priceUnit, post.getAverageWeight(),
                weightUnit, request.quantity());
        if (total.compareTo(MAX_ORDER_TOTAL) > 0) {
            throw new InvalidRequestStateException(
                    "Maximum order total is " + MAX_ORDER_TOTAL + " MMK.");
        }

        // Payment method snapshot -- must belong to the seller, otherwise a
        // buyer could point an order at some other user's account details.
        String methodName = null;
        String accountNumber = null;
        if (request.sellerPaymentMethodId() != null) {
            UserPaymentMethod method = userPaymentMethodRepository.findById(request.sellerPaymentMethodId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Payment method " + request.sellerPaymentMethodId() + " was not found."));
            if (!method.getUser().getId().equals(post.getCreator().getId())) {
                throw new InvalidRequestStateException(
                        "That payment method does not belong to this post's seller.");
            }
            methodName = method.getMethodName();
            accountNumber = method.getAccountNumber();
        }

        // Built LAST, once nothing else can reject this order -- it is what
        // stores the slip images on the filesystem, which no transaction
        // rolls back, so every validation that used to run after it left
        // orphan files behind on failure.
        List<MarketplaceOrderPaymentSlip> slips = buildPaymentSlips(request.paymentSlipsJson(), paymentSlipImages, total);

        MarketplaceOrder order = new MarketplaceOrder();
        order.setSalesPost(post);
        order.setSeller(post.getCreator());
        order.setBuyer(buyer);
        order.setBuyerName(firstNonBlank(request.buyerName(), buyer.getFullName(), buyer.getUsername()));
        order.setBuyerPhone(firstNonBlank(request.buyerPhone(), buyer.getPhoneNumber()));
        order.setBuyerLocation(firstNonBlank(request.buyerLocation(), buyer.getLocation()));
        order.setQuantity(request.quantity());
        order.setAverageWeight(post.getAverageWeight());
        order.setWeightUnit(weightUnit);
        order.setUnitPrice(post.getPrice());
        order.setPriceUnit(priceUnit);
        order.setTotalAmount(total);
        order.setPaymentMethodName(methodName);
        order.setPaymentAccountNumber(accountNumber);
        requireExactlyOneSource(order);
        attachSlips(order, slips);
        // status PENDING and seenBySeller false come from the entity defaults.

        MarketplaceOrder saved = orderRepository.save(order);
        notificationService.notifyOrderReceived(saved);
        return toResponse(saved);
    }

    /**
     * The buyer accepts a farmer's offer on their own demand post and pays for
     * it, in one transaction.
     *
     * <p>Accept and pay are deliberately a single call rather than two. If the
     * buyer could accept first and check out afterwards, a buyer who abandoned
     * the payment form would leave the offer ACCEPTED (reserved) with no order
     * to show for it, blocking every other farmer's offer from ever being
     * reservable (see BuyRequestOfferServiceImpl.acceptOffer's one-reservation-
     * at-a-time guard) -- with no order to reject, there would be nothing to
     * release that reservation. Here nothing is committed until the slip and
     * transaction reference are in: if order creation fails, the accept rolls
     * back with it and the offer is left PENDING, exactly as if nothing
     * happened.
     *
     * <p>Note what this call does NOT do: it does not mark the demand post
     * FULFILLED and does not auto-decline rival offers. Those only happen once
     * the farmer actually confirms the order this creates -- see accept()'s
     * offer-fulfillment block below. Until then the post stays OPEN and other
     * farmers may still submit fresh offers, even while this one sits PENDING
     * awaiting the farmer's decision.
     */
    @Override
    public MarketplaceOrderResponse placeOrderFromOffer(Long buyerId, CreateOfferOrderRequest request,
                                                        List<MultipartFile> paymentSlipImages) {
        if (request == null || request.offerId() == null) {
            throw new IllegalArgumentException("offerId is required.");
        }

        BuyRequestOffer offer = buyRequestOfferRepository.findById(request.offerId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offer " + request.offerId() + " was not found."));

        // LOCK 1 -- the batch, before anything is mutated. Checking out an
        // offer converts an open quote into a real reservation, so it belongs
        // under the same lock as every other bird-committing route.
        Batch lockedBatch = lockBatchOf(offer.getBatch());
        if (lockedBatch != null) {
            // The offer was validated when it was quoted, possibly weeks ago.
            // A batch that has since completed -- sold out or past day 50 --
            // cannot honour it, and letting the checkout through would create
            // an order nobody can ever deliver against.
            batchAvailabilityService.requireSellableBatch(lockedBatch);
        }

        // Price the order from the offer's own terms before anything is
        // mutated, so an unpriceable legacy offer fails cleanly rather than
        // after the demand post has been marked fulfilled.
        PriceUnit priceUnit = offer.getPriceUnit() != null ? offer.getPriceUnit() : PriceUnit.PER_VISS;
        WeightUnit weightUnit = offer.getWeightUnit() != null ? offer.getWeightUnit() : WeightUnit.VISS;
        if (offer.getOfferedQuantity() == null || offer.getOfferedQuantity() <= 0) {
            throw new InvalidRequestStateException("This offer has no quantity, so it cannot be checked out.");
        }
        // Should already be unreachable -- BuyRequestOfferServiceImpl.submitOffer
        // rejects an under-100 quantity at offer creation, and offeredQuantity is
        // never editable by the buyer at checkout -- but this is the actual
        // order-creation boundary, so it gets its own check rather than trusting
        // an upstream one silently loosened later.
        if (offer.getOfferedQuantity() < MIN_ORDER_QUANTITY) {
            throw new InvalidRequestStateException(
                    "Minimum order quantity is " + MIN_ORDER_QUANTITY + " birds.");
        }

        // THE stock reservation point for an offer -- see BatchAvailabilityService's
        // class javadoc. A merely-PENDING offer never held these birds, so the
        // farmer may have sold them through another channel (another post,
        // another offer, or the farm gate) while this one sat unanswered. This
        // is the first moment they are actually claimed, so it has to run
        // under the batch lock taken above, and it has to run BEFORE
        // acceptOffer() below reserves the offer -- a stock failure here must
        // leave the offer PENDING, not ACCEPTED with no order behind it.
        if (lockedBatch != null) {
            int stillAvailable = batchAvailabilityService.sellableCount(lockedBatch);
            if (offer.getOfferedQuantity() > stillAvailable) {
                throw new InvalidRequestStateException(
                        "'" + batchAvailabilityService.displayLabelOf(lockedBatch) + "' တွင် ကြက် "
                                + stillAvailable + " ကောင်သာ ကျန်တော့သဖြင့် ဤကမ်းလှမ်းချက် ("
                                + offer.getOfferedQuantity() + " ကောင်) ကို လက်ခံ၍ မရတော့ပါ။ "
                                + "ရောင်းသူထံ ကြက်များ အခြားနည်းလမ်းဖြင့် ကုန်သွားပြီ ဖြစ်နိုင်ပါသည်။");
            }
        }

        BigDecimal total = MarketplacePricing.computeTotal(offer.getOfferedPrice(), priceUnit,
                offer.getAverageWeight(), weightUnit, offer.getOfferedQuantity());
        if (total.compareTo(MAX_ORDER_TOTAL) > 0) {
            throw new InvalidRequestStateException(
                    "Maximum order total is " + MAX_ORDER_TOTAL + " MMK.");
        }

        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + buyerId + " was not found."));
        User seller = offer.getFarmer();

        // Ownership ("is this my demand post?"), offer-still-PENDING,
        // request-not-already-fulfilled, and no-other-offer-already-reserved
        // are all enforced here. It only reserves THIS offer (ACCEPTED) --
        // rival offers stay PENDING and the request stays OPEN until the
        // farmer actually confirms the order created below, see accept()'s
        // offer-fulfillment block further down this class.
        buyRequestOfferService.acceptOffer(buyerId, offer.getId());

        String methodName = null;
        String accountNumber = null;
        if (request.sellerPaymentMethodId() != null) {
            UserPaymentMethod method = userPaymentMethodRepository.findById(request.sellerPaymentMethodId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Payment method " + request.sellerPaymentMethodId() + " was not found."));
            if (!method.getUser().getId().equals(seller.getId())) {
                throw new InvalidRequestStateException(
                        "That payment method does not belong to this offer's seller.");
            }
            methodName = method.getMethodName();
            accountNumber = method.getAccountNumber();
        }

        // Built last -- see the note in placeOrder.
        List<MarketplaceOrderPaymentSlip> slips = buildPaymentSlips(request.paymentSlipsJson(), paymentSlipImages, total);

        MarketplaceOrder order = new MarketplaceOrder();
        order.setBuyRequestOffer(offer);
        order.setSeller(seller);
        order.setBuyer(buyer);
        order.setBuyerName(firstNonBlank(request.buyerName(), buyer.getFullName(), buyer.getUsername()));
        order.setBuyerPhone(firstNonBlank(request.buyerPhone(), buyer.getPhoneNumber()));
        order.setBuyerLocation(firstNonBlank(request.buyerLocation(), buyer.getLocation()));
        order.setQuantity(offer.getOfferedQuantity());
        order.setAverageWeight(offer.getAverageWeight());
        order.setWeightUnit(weightUnit);
        order.setUnitPrice(offer.getOfferedPrice());
        order.setPriceUnit(priceUnit);
        order.setTotalAmount(total);
        order.setPaymentMethodName(methodName);
        order.setPaymentAccountNumber(accountNumber);
        requireExactlyOneSource(order);
        attachSlips(order, slips);

        MarketplaceOrder saved = orderRepository.save(order);
        notificationService.notifyOrderReceived(saved);
        return toResponse(saved);
    }

    // An order describes exactly one deal. Enforced here rather than in the
    // schema because no portable column constraint expresses "exactly one of
    // these two FKs".
    private void requireExactlyOneSource(MarketplaceOrder order) {
        boolean hasPost = order.getSalesPost() != null;
        boolean hasOffer = order.getBuyRequestOffer() != null;
        if (hasPost == hasOffer) {
            throw new IllegalStateException(
                    "An order must reference exactly one of a sales post or a buy-request offer.");
        }
    }

    /**
     * Takes the pessimistic write lock on a batch, re-reading it through the
     * locking finder.
     *
     * <p>Returns null for a null input -- legacy posts and offers exist whose
     * batch link predates the marketplace/batch linkage, and refusing to serve
     * them would break rows that were valid when they were written. Callers
     * skip the batch-dependent checks in that case, which is the same thing the
     * rest of this codebase already does for a null batch.
     */
    private Batch lockBatchOf(Batch unlocked) {
        if (unlocked == null || unlocked.getId() == null) {
            return null;
        }
        return batchRepository.findByIdForUpdate(unlocked.getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Batch " + unlocked.getId() + " was not found."));
    }

    @Override
    @Transactional(readOnly = true)
    public List<MarketplaceOrderResponse> listForSeller(Long sellerId) {
        return orderRepository.findBySellerIdOrderByOrderedAtDesc(sellerId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MarketplaceOrderResponse> listForBuyer(Long buyerId) {
        return orderRepository.findByBuyerIdOrderByOrderedAtDesc(buyerId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MarketplaceOrderResponse getForParticipant(Long userId, Long orderId) {
        return toResponse(requireParticipant(userId, orderId));
    }

    @Override
    public MarketplaceOrderResponse accept(Long sellerId, Long orderId) {
        // LOCK 0 -- the order itself, before anything else. See
        // MarketplaceOrderRepository.findByIdForUpdate: without this, two
        // concurrent accept() calls on the same order (double-click, retried
        // request) can both read PENDING before either commits and both run
        // the rest of this method, double-deducting stock.
        MarketplaceOrder order = findOrderForUpdate(orderId);
        requireSeller(order, sellerId);
        requirePending(order);

        // LOCK 1 -- the batch behind this order, whichever route it came by.
        // Taken before the sales-post lock below, and before any availability
        // read, for the two reasons in the class javadoc: it serialises the
        // over-sell check, and it removes the accept/accept deadlock.
        Batch soldFrom = lockBatchOf(batchBehind(order));

        if (soldFrom != null) {
            // The run must still be live. Neither order route checked this, so
            // a completed batch could keep taking and approving orders.
            batchAvailabilityService.requireSellableBatch(soldFrom);
        }

        // An offer order has no sell post to decrement, but it does have the
        // ကြက်ခြံ the farmer quoted from, and accepting it is what commits those
        // birds. The deduction needs no column write: sumAcceptedQuantityByBatchId
        // counts offer orders too, so the instant this order flips to ACCEPTED
        // every availability read for that batch drops by its quantity -- which
        // is what stops the same birds being offered or posted again.
        //
        // Re-checked here and not only at submit time because stock moves in
        // between: the farmer can log mortality, or accept another order out of
        // the same batch, between quoting and accepting.
        //
        // NOTE THE THIRD ARGUMENT. This order is still PENDING and offer-backed,
        // so it is already inside committedCount -- the old two-argument call
        // compared the order's quantity against a pool that had that same
        // quantity taken out of it. A 100-bird order on a 100-bird batch
        // computed "0 birds remain" and could never be accepted at all; every
        // offer order for more than half the flock failed the same way. Passing
        // the order's id adds its own reservation back.
        if (order.getBuyRequestOffer() != null && soldFrom != null) {
            if (!batchAvailabilityService.fitsInBatch(soldFrom, order.getQuantity(), order.getId())) {
                throw new InvalidRequestStateException(
                        "'" + batchAvailabilityService.displayLabelOf(soldFrom) + "' တွင် ကြက် "
                                + batchAvailabilityService.sellableCountExcludingOrder(soldFrom, order.getId())
                                + " ကောင်သာ ကျန်ပါသည်။ ဤအော်ဒါ၏ " + order.getQuantity()
                                + " ကောင်ကို လက်မခံနိုင်ပါ။");
            }
        }

        // Sell-post orders deduct from the post's own stock counter as well --
        // that is what makes a sold-out post drop off the public feed.
        if (order.getSalesPost() != null) {
            // LOCK 2 -- re-check stock under a row lock at accept time, not just
            // at order time: several PENDING orders can be sitting against the
            // same post, and accepting them all must not oversell it.
            SalesPost post = salesPostRepository.findByIdForUpdate(order.getSalesPost().getId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Sales post " + order.getSalesPost().getId() + " was not found."));
            Integer remaining = post.getQuantity();
            // The stricter of the post's own counter and the batch's true
            // physical stock (SalesPostServiceImpl.effectiveQuantity applies
            // the same cap for display -- this is the accept-time version of
            // that same check). The post's counter only ever moves when an
            // order against THIS post is accepted, right here -- a farm-gate
            // sale or mortality shrinks the batch without ever touching it,
            // so a stale, over-quantified post could otherwise still be
            // accepted against birds that no longer exist. deliverableCount,
            // not sellableCount: sellableCount would ALSO subtract this very
            // post's own live quantity, which makes no sense when the post
            // itself is the thing being checked, not a competing reservation.
            Integer effectiveRemaining = remaining;
            if (soldFrom != null) {
                int deliverable = batchAvailabilityService.deliverableCount(soldFrom);
                effectiveRemaining = effectiveRemaining == null ? deliverable : Math.min(effectiveRemaining, deliverable);
            }
            if (effectiveRemaining != null) {
                if (order.getQuantity() > effectiveRemaining) {
                    throw new InvalidRequestStateException(
                            "Only " + effectiveRemaining + " bird(s) are left on this post; this order asks for "
                                    + order.getQuantity() + ". Reject it or reduce the order.");
                }
                // The automatic deduction, off the post's OWN raw counter --
                // deliverableCount already reflects farm-gate/mortality
                // reality independently of it, so writing the capped figure
                // back here would corrupt the post's own bookkeeping instead
                // of just gating this accept. Once this hits 0 the post stops
                // being returned by SalesPostServiceImpl.listPosts(), i.e. it
                // disappears from the marketplace with no further action
                // from the seller.
                if (remaining != null) {
                    post.setQuantity(remaining - order.getQuantity());
                    salesPostRepository.save(post);
                }
            }
        }

        order.setStatus(OrderStatus.ACCEPTED);
        order.setRespondedAt(LocalDateTime.now());
        order.setRejectionReason(null);
        order.setSeenBySeller(true);
        // The buyer now has an answer they haven't read -- lights their badge.
        order.setResponseSeenByBuyer(false);

        MarketplaceOrder saved = orderRepository.save(order);

        // This sale may have emptied the batch. If it did, every OTHER live
        // post and open offer backed by the same ကြက်ခြံ is now unfulfillable
        // and has to come off the marketplace -- accept() only ever zeroed the
        // one post the order came through, so a second post on the same batch
        // used to keep advertising birds that had just been sold out from under
        // it. Runs in this transaction so the sale and the cleanup commit
        // together; a sold-out batch can never be left with live listings.
        if (soldFrom != null) {
            batchAvailabilityService.closeListingsIfSoldOut(soldFrom);
            // ...and if that sale took the last bird, the run is over. Ordered
            // AFTER closeListingsIfSoldOut deliberately: completing first would
            // briefly leave a COMPLETED batch with live posts still on the
            // public feed. Both read the sale back out of the repositories, so
            // both have to come after orderRepository.save() above.
            batchCompletionService.completeIfSoldOut(soldFrom);
        }

        // THE completion-CHECK point for an offer-backed order. placeOrderFromOffer()
        // only ever reserved the offer (ACCEPTED) -- the demand post itself
        // stayed OPEN, and every rival offer stayed exactly as it was, right up
        // until now: the farmer confirming this order is what this project
        // treats as "the deal is real", so it is what moves birds from
        // "reserved" into "confirmed". Runs in the same transaction as the
        // order's own ACCEPTED write above, so a failure anywhere in this
        // method (e.g. the stock checks earlier) leaves the post OPEN and every
        // offer untouched, same as if accept() had never been called.
        //
        // PARTIAL FULFILLMENT: confirming this order does not by itself mean
        // the whole demand post is done -- multiple offers (from the same or
        // different farmers) can each be accepted and confirmed against the
        // same post, per acceptOffer()'s capacity check. The post only
        // becomes FULFILLED once the CUMULATIVE confirmed quantity reaches or
        // exceeds the post's original target; until then it stays OPEN and
        // every rival offer is left exactly as it was so the remainder can
        // still be filled.
        if (order.getBuyRequestOffer() != null) {
            BuyRequestOffer wonOffer = order.getBuyRequestOffer();
            BuyRequest buyRequest = wonOffer.getBuyRequest();
            // Guards against a rare race rather than one this project expects in
            // normal use: the buyer manually marked the SAME post complete
            // (BuyRequestServiceImpl.markFulfilled) while this order sat PENDING.
            // That path already ran the FULFILLED + auto-decline cascade (with no
            // "winner" to spare), so redoing it here would only overwrite
            // fulfilledWithOffer/fulfilledAt with this offer's data and attribute
            // the completion to the wrong deal. The order itself still gets
            // ACCEPTED below regardless -- the birds were already validated and
            // committed by the stock checks earlier in this method.
            if (buyRequest.getDemandStatus() != DemandStatus.FULFILLED) {
                // order.save() above already ran in this transaction, so this sum
                // (via a JPQL query) triggers Hibernate's auto-flush and sees the
                // order's just-written ACCEPTED status, including it here.
                Integer target = buyRequest.getQuantity();
                int confirmed = orderRepository.sumAcceptedQuantityByBuyRequestId(buyRequest.getId());
                boolean reachedTarget = target == null || confirmed >= target;
                if (reachedTarget) {
                    buyRequest.setDemandStatus(DemandStatus.FULFILLED);
                    buyRequest.setFulfilledAt(LocalDateTime.now());
                    buyRequest.setFulfilledWithOffer(wonOffer);
                    buyRequestRepository.save(buyRequest);
                    // Requirement: every other offer still capable of turning into a
                    // deal -- PENDING (an open quote from a rival farmer) or ACCEPTED
                    // (another reservation that never got confirmed in time) -- is
                    // now automatically rejected, since the target has been met.
                    buyRequestOfferService.autoDeclineOtherOffers(buyRequest, wonOffer.getId());
                }
                // else: partially fulfilled. Leave demandStatus OPEN,
                // fulfilledAt/fulfilledWithOffer untouched, and every other offer
                // alone -- the post still needs more birds.
            }
        }

        notificationService.notifyOrderAccepted(saved);
        return toResponse(saved);
    }

    /** The ကြက်ခြံ an order draws its birds from, whichever route it came by. */
    private Batch batchBehind(MarketplaceOrder order) {
        if (order.getSalesPost() != null) {
            return order.getSalesPost().getBatch();
        }
        return order.getBuyRequestOffer() != null ? order.getBuyRequestOffer().getBatch() : null;
    }

    @Override
    public MarketplaceOrderResponse reject(Long sellerId, Long orderId, RejectOrderRequest request) {
        // LOCK 0 -- see the identical note in accept(). Also closes a
        // reject-vs-accept race on the same order (a seller double-clicking
        // Accept then Reject, or two tabs): whichever call acquires this lock
        // first wins requirePending(); the other blocks, then fails it once it
        // sees the now-non-PENDING status, instead of both proceeding.
        MarketplaceOrder order = findOrderForUpdate(orderId);
        requireSeller(order, sellerId);
        requirePending(order);

        order.setStatus(OrderStatus.REJECTED);
        order.setRespondedAt(LocalDateTime.now());
        order.setRejectionReason(request != null && StringUtils.hasText(request.reason())
                ? request.reason().trim() : null);
        order.setSeenBySeller(true);
        // A rejection is an answer too -- badging it as well means a buyer
        // never has to guess why their order went quiet.
        order.setResponseSeenByBuyer(false);

        MarketplaceOrder saved = orderRepository.save(order);

        // An offer-backed order's demand post is only committed FULFILLED once
        // the farmer CONFIRMS the order -- see accept()'s offer-fulfillment
        // block above. A still-PENDING order like this one therefore never
        // touched buyRequest.demandStatus, so there is nothing to reopen here
        // (the post was never closed). What DOES need releasing is the offer's
        // own reservation: acceptOffer() refuses to let a second offer on the
        // same request become ACCEPTED while this one holds that status, so
        // rejecting the order has to free it, or the buyer would have no way to
        // accept a different farmer's offer after this one falls through. There
        // is no dedicated "the resulting order was rejected" offer status, and
        // DECLINED already reads as "this did not go through" on both the
        // farmer's Offers tab and the buyer's post -- rival offers were never
        // touched in the first place, so there is nothing to revive for them.
        if (order.getBuyRequestOffer() != null) {
            BuyRequestOffer offer = order.getBuyRequestOffer();
            offer.setStatus(OfferStatus.DECLINED);
            offer.setRespondedAt(LocalDateTime.now());
            buyRequestOfferRepository.save(offer);
        }

        notificationService.notifyOrderRejected(saved);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public SellerOrderBadgeResponse sellerBadge(Long sellerId) {
        return new SellerOrderBadgeResponse(
                orderRepository.countBySellerIdAndSeenBySellerFalse(sellerId),
                orderRepository.countBySellerIdAndStatus(sellerId, OrderStatus.PENDING));
    }

    @Override
    public void markAllSeen(Long sellerId) {
        orderRepository.markAllSeenForSeller(sellerId);
    }

    @Override
    @Transactional(readOnly = true)
    public BuyerOrderBadgeResponse buyerBadge(Long buyerId) {
        return new BuyerOrderBadgeResponse(
                orderRepository.countByBuyerIdAndStatusInAndResponseSeenByBuyerFalse(
                        buyerId, List.of(OrderStatus.ACCEPTED, OrderStatus.REJECTED)),
                orderRepository.countByBuyerIdAndStatus(buyerId, OrderStatus.PENDING));
    }

    @Override
    public void markAllResponsesSeen(Long buyerId) {
        orderRepository.markAllResponsesSeenForBuyer(buyerId);
    }

    /**
     * How many KPay transfers an order of this total requires -- ceil(total /
     * PER_TRANSFER_LIMIT), floored at 1 so a zero/negative total (should
     * already be unreachable; every caller validates its total is positive
     * before this runs) never asks for zero slips.
     */
    private int requiredSlipCount(BigDecimal total) {
        BigDecimal[] divRem = total.divideAndRemainder(PER_TRANSFER_LIMIT);
        int count = divRem[0].intValue();
        if (divRem[1].signum() > 0) {
            count++;
        }
        return Math.max(count, 1);
    }

    private List<PaymentSlipInput> parseSlipsJson(String json) {
        if (!StringUtils.hasText(json)) {
            throw new IllegalArgumentException("paymentSlipsJson is required.");
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<PaymentSlipInput>>() {
            });
        } catch (Exception e) {
            throw new IllegalArgumentException("paymentSlipsJson is not valid JSON.");
        }
    }

    /**
     * Validates and builds the {@link MarketplaceOrderPaymentSlip} rows for an
     * order, from the buyer's JSON row array paired positionally with the
     * uploaded slip images -- row {@code i} of {@code json} goes with
     * {@code images.get(i)}.
     *
     * <p>Every rule below exists because KPay caps a single transfer at
     * {@link #PER_TRANSFER_LIMIT}: the row count must be at least
     * {@link #requiredSlipCount(BigDecimal)} for {@code expectedTotal} (the
     * buyer cannot under-split into transfers KPay wouldn't allow -- an
     * uneven split, e.g. 7L + 5L + ... on a 27L order, may legitimately need
     * MORE rows than this minimum), each row's amount must fit under the
     * per-transfer cap, and the rows' amounts must sum to EXACTLY
     * {@code expectedTotal} -- otherwise a buyer could under-report one slip
     * and pocket the difference, or claim to have paid more than the order
     * actually costs.
     *
     * <p>Each reference is checked for reuse the same way the old single-slip
     * {@code transactionLast6} was (see MarketplaceOrderPaymentSlipRepository
     * .existsByTransactionReference): once within this submission (a buyer
     * pasting the same slip twice) and once against every slip ever recorded
     * (a buyer reusing one real transfer to fake paying for two orders). The
     * DB-level unique index in db/migration/marketplace_order_payment_slips
     * .sql is what actually makes the second case race-proof; this is what
     * makes the rejection intelligible.
     *
     * <p>Nothing here is stored until every row has passed every check --
     * store() (a filesystem write no transaction rolls back) only runs in the
     * final loop, so a rejected order never leaves an orphan slip image
     * behind. Callers must call this LAST, once nothing else can reject the
     * order, for the same reason.
     */
    private List<MarketplaceOrderPaymentSlip> buildPaymentSlips(String paymentSlipsJson,
                                                                 List<MultipartFile> images,
                                                                 BigDecimal expectedTotal) {
        List<PaymentSlipInput> inputs = parseSlipsJson(paymentSlipsJson);
        List<MultipartFile> files = images == null ? List.of() : images;

        if (inputs.isEmpty()) {
            throw new IllegalArgumentException("At least one payment slip is required.");
        }
        if (inputs.size() != files.size()) {
            throw new IllegalArgumentException("Each payment slip needs exactly one slip image.");
        }

        int required = requiredSlipCount(expectedTotal);
        if (inputs.size() < required) {
            throw new IllegalArgumentException(
                    "This order (" + expectedTotal + " MMK) needs at least " + required
                            + " KPay transfer(s) of at most " + PER_TRANSFER_LIMIT + " MMK each.");
        }

        BigDecimal sum = BigDecimal.ZERO;
        Set<String> referencesInThisOrder = new HashSet<>();
        List<String> references = new ArrayList<>(inputs.size());
        for (int i = 0; i < inputs.size(); i++) {
            PaymentSlipInput input = inputs.get(i);
            int rowNumber = i + 1;

            if (input == null || input.transferAmount() == null || input.transferAmount().signum() <= 0) {
                throw new IllegalArgumentException(
                        "Slip " + rowNumber + ": a transfer amount greater than zero is required.");
            }
            if (input.transferAmount().compareTo(PER_TRANSFER_LIMIT) > 0) {
                throw new IllegalArgumentException(
                        "Slip " + rowNumber + ": a single KPay transfer cannot exceed " + PER_TRANSFER_LIMIT + " MMK.");
            }
            String reference = input.transactionReference() == null ? "" : input.transactionReference().trim();
            if (reference.isEmpty() || reference.length() > 100) {
                throw new IllegalArgumentException(
                        "Slip " + rowNumber + ": a transaction reference number is required.");
            }
            if (!referencesInThisOrder.add(reference)) {
                throw new IllegalArgumentException(
                        "Slip " + rowNumber + ": transaction reference " + reference + " is repeated in this order.");
            }
            if (paymentSlipRepository.existsByTransactionReference(reference)) {
                throw new DuplicateResourceException(
                        "ဤ ငွေလွှဲနံပါတ် (" + reference + ") ကို အခြား ငွေလွှဲပြေစာတစ်ခုတွင် အသုံးပြုပြီး ဖြစ်ပါသည်။ "
                                + "ငွေလွှဲနံပါတ် အမှန်ကို ထည့်သွင်းပါ။");
            }
            MultipartFile file = files.get(i);
            if (file == null || file.isEmpty()) {
                throw new IllegalArgumentException("Slip " + rowNumber + ": a slip image is required.");
            }

            sum = sum.add(input.transferAmount());
            references.add(reference);
        }

        if (sum.compareTo(expectedTotal) != 0) {
            throw new IllegalArgumentException(
                    "The payment slips total " + sum + " MMK, which does not match the order total of "
                            + expectedTotal + " MMK.");
        }

        List<MarketplaceOrderPaymentSlip> slips = new ArrayList<>(inputs.size());
        for (int i = 0; i < inputs.size(); i++) {
            MarketplaceOrderPaymentSlip slip = new MarketplaceOrderPaymentSlip();
            slip.setSequenceNo(i + 1);
            slip.setTransferAmount(inputs.get(i).transferAmount());
            slip.setTransactionReference(references.get(i));
            // store() itself validates the file is an image type.
            slip.setSlipImageUrl(
                    fileStorageService.store(files.get(i), "order-payment-slips", "order-slip-" + (i + 1)));
            slips.add(slip);
        }
        return slips;
    }

    private void attachSlips(MarketplaceOrder order, List<MarketplaceOrderPaymentSlip> slips) {
        for (MarketplaceOrderPaymentSlip slip : slips) {
            slip.setOrder(order);
        }
        order.getPaymentSlips().addAll(slips);
    }

    private String firstNonBlank(String... candidates) {
        for (String candidate : candidates) {
            if (StringUtils.hasText(candidate)) return candidate.trim();
        }
        return null;
    }

    private MarketplaceOrder findOrder(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order " + orderId + " was not found."));
    }

    // Locked variant of findOrder(), for accept()/reject() only -- see
    // MarketplaceOrderRepository.findByIdForUpdate for why those two need it
    // and every read-only caller (getForParticipant) deliberately does not.
    private MarketplaceOrder findOrderForUpdate(Long orderId) {
        return orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order " + orderId + " was not found."));
    }

    private void requireSeller(MarketplaceOrder order, Long sellerId) {
        if (!order.getSeller().getId().equals(sellerId)) {
            throw new UnauthorizedActionException("Order " + order.getId() + " does not belong to you.");
        }
    }

    private MarketplaceOrder requireParticipant(Long userId, Long orderId) {
        MarketplaceOrder order = findOrder(orderId);
        if (!order.getSeller().getId().equals(userId) && !order.getBuyer().getId().equals(userId)) {
            throw new UnauthorizedActionException("Order " + orderId + " does not belong to you.");
        }
        return order;
    }

    private void requirePending(MarketplaceOrder order) {
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new InvalidRequestStateException(
                    "Order " + order.getId() + " has already been " + order.getStatus() + ".");
        }
    }

    /**
     * ကြက်ခြံအမည် behind an order, for the voucher and the seller's order list.
     *
     * <p>Resolves for both kinds of order now. A sell-post order traces through
     * the post's batch; an offer order traces through the batch the farmer
     * picked when they quoted -- which is required on every offer, so an offer
     * order always has a farm to name. Previously this returned null for offer
     * orders and the buyer's receipt simply omitted the farm.
     *
     * <p>Name resolution itself lives in BatchAvailabilityService.farmNameOf,
     * which prefers the farm's live name over the batch's copy of it.
     *
     * <p>Both hops are LAZY; every caller of toResponse runs inside a
     * transaction, so the session is open when they resolve.
     */
    private String resolveFarmName(SalesPost post, BuyRequestOffer offer) {
        Batch batch = null;
        if (post != null) {
            batch = post.getBatch();
        } else if (offer != null) {
            batch = offer.getBatch();
        }
        return batchAvailabilityService.farmNameOf(batch);
    }

    private MarketplaceOrderResponse toResponse(MarketplaceOrder order) {
        SalesPost post = order.getSalesPost();
        BuyRequestOffer offer = order.getBuyRequestOffer();
        User seller = order.getSeller();
        User buyer = order.getBuyer();

        // Offer orders have no sell post, so the label falls back to the
        // demand post the offer was made against -- that's the thing both
        // sides recognise this order by.
        String title = post != null
                ? post.getTitle()
                : (offer != null && offer.getBuyRequest() != null ? offer.getBuyRequest().getTitle() : null);

        return new MarketplaceOrderResponse(
                order.getId(),
                post != null ? post.getId() : null,
                offer != null ? offer.getId() : null,
                title,
                post != null ? post.getPhotoUrl() : null,
                post != null ? post.getQuantity() : null,
                resolveFarmName(post, offer),
                seller.getId(),
                seller.getUsername(),
                seller.getPhoneNumber(),
                buyer.getId(),
                buyer.getUsername(),
                order.getBuyerName(),
                order.getBuyerPhone(),
                order.getBuyerLocation(),
                order.getQuantity(),
                order.getAverageWeight(),
                order.getWeightUnit(),
                order.getUnitPrice(),
                order.getPriceUnit(),
                order.getTotalAmount(),
                order.getPaymentMethodName(),
                order.getPaymentAccountNumber(),
                order.getPaymentScreenshotUrl(),
                order.getTransactionLast6(),
                order.getPaymentSlips().stream()
                        .map(s -> new PaymentSlipResponse(
                                s.getId(), s.getSequenceNo(), s.getTransferAmount(),
                                s.getTransactionReference(), s.getSlipImageUrl()))
                        .toList(),
                order.getStatus(),
                order.getRejectionReason(),
                order.getSeenBySeller(),
                order.getResponseSeenByBuyer(),
                order.getOrderedAt(),
                order.getRespondedAt());
    }
}
