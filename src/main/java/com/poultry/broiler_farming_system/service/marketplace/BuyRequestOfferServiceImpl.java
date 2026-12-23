package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestMatchBatchResponse;
import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestOfferResponse;
import com.poultry.broiler_farming_system.dto.marketplace.SubmitOfferRequest;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BuyRequest;
import com.poultry.broiler_farming_system.entity.BuyRequestOffer;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.DemandStatus;
import com.poultry.broiler_farming_system.entity.enums.OfferStatus;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.BuyRequestOfferRepository;
import com.poultry.broiler_farming_system.repository.BuyRequestRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.moderation.ContentModerationService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import com.poultry.broiler_farming_system.service.user.UserPaymentMethodService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BuyRequestOfferServiceImpl implements BuyRequestOfferService {

    // The platform is wholesale/bulk only. Enforced here (not just at
    // checkout in MarketplaceOrderServiceImpl) because offeredQuantity is
    // fixed by the farmer at offer time and never editable by the buyer
    // afterwards -- rejecting it here is what gives the farmer the feedback
    // instead of the buyer discovering it stuck at checkout.
    private static final int MIN_ORDER_QUANTITY = 100;

    private final BuyRequestOfferRepository offerRepository;
    private final BuyRequestRepository buyRequestRepository;
    private final MarketplaceOrderRepository orderRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final ContentModerationService contentModerationService;
    private final BatchAvailabilityService batchAvailabilityService;
    private final NotificationService notificationService;
    private final UserPaymentMethodService userPaymentMethodService;

    @Override
    @Transactional(readOnly = true)
    public List<BuyRequestMatchBatchResponse> listMyActiveBatches(Long farmerId) {
        // availableCount, not initialChickenCount: the form has to show what is
        // actually left in the ကြက်ခြံ after mortality and after birds already
        // committed to accepted orders, or a farmer quotes stock they no longer
        // have. Zero-stock batches, and ones under BatchAvailabilityService's
        // minimum sell age, are both kept in the list rather than filtered out
        // so the form can show them greyed out with the reason -- see
        // sellableByAge below -- instead of silently vanishing or, worse,
        // letting the farmer fill out the whole offer form only to have
        // submitOffer() refuse it at the very end for a reason they were never
        // shown.
        return batchRepository.findByFarmerIdOrderByCreatedDateDesc(farmerId).stream()
                .filter(b -> b.getStatus() == BatchStatus.ACTIVE && Boolean.TRUE.equals(b.getIsStarted()))
                .map(b -> new BuyRequestMatchBatchResponse(
                        b.getId(),
                        batchAvailabilityService.displayLabelOf(b),
                        batchAvailabilityService.deliverableCount(b),
                        batchAvailabilityService.sellableCount(b),
                        batchAvailabilityService.isOldEnoughToSell(b),
                        batchAvailabilityService.formatFarmAddress(b.getFarm())))
                .toList();
    }

    @Override
    public BuyRequestOfferResponse submitOffer(Long farmerId, Long requestId, SubmitOfferRequest request) {
        BuyRequest buyRequest = buyRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Buy request " + requestId + " was not found."));

        if (buyRequest.getStatus() != PostStatus.APPROVED || buyRequest.getDemandStatus() != DemandStatus.OPEN) {
            throw new InvalidRequestStateException(
                    "Buy request " + requestId + " is not open for offers.");
        }
        if (buyRequest.getCreator().getId().equals(farmerId)) {
            throw new UnauthorizedActionException("You cannot make an offer on your own buy post.");
        }
        if (request == null) {
            throw new IllegalArgumentException("An offer body is required.");
        }
        // An offer is now a firm, priceable quote rather than a note: the
        // buyer's Accept opens a checkout that has to show a real total, so
        // price, quantity and average weight are all mandatory. (Previously
        // any one of price/quantity/message was enough -- a message-only offer
        // could not be checked out.)
        if (request.offeredPrice() == null || request.offeredPrice().signum() <= 0) {
            throw new IllegalArgumentException("တစ်ပိဿာဈေး (price per viss) is required and must be greater than zero.");
        }
        if (request.offeredQuantity() == null || request.offeredQuantity() <= 0) {
            throw new IllegalArgumentException("offered quantity is required and must be greater than zero.");
        }
        if (request.offeredQuantity() < MIN_ORDER_QUANTITY) {
            throw new IllegalArgumentException("Minimum order quantity is " + MIN_ORDER_QUANTITY + " birds.");
        }
        // Partial fulfillment: a farmer cannot offer more than the request's
        // remaining capacity (target minus already-confirmed orders minus
        // other offers currently ACCEPTED-but-unconfirmed) -- otherwise the
        // buyer would only find out at acceptOffer() time, after the farmer
        // has already been told "your offer went through." Mirrors
        // acceptOffer()'s own capacity check, see remainingCapacity()'s
        // javadoc.
        Integer remainingForOffer = remainingCapacity(buyRequest);
        if (remainingForOffer != null && request.offeredQuantity() > remainingForOffer) {
            throw new InvalidRequestStateException(
                    "ဤ ဝယ်လိုမှု ပို့စ်တွင် ကြက် " + remainingForOffer + " ကောင်သာ ကျန်ပါသည်။ ကမ်းလှမ်းချက်၌ "
                            + request.offeredQuantity() + " ကောင် ရေးထားသဖြင့် မပေးပို့နိုင်ပါ။");
        }
        if (request.averageWeight() == null || request.averageWeight().signum() <= 0) {
            throw new IllegalArgumentException(
                    "ပျမ်းမျှပိဿာ (average weight per bird) is required and must be greater than zero.");
        }
        if (!StringUtils.hasText(request.farmAddress())) {
            throw new IllegalArgumentException(
                    "ကြက်ခြံ၏နေရပ်လိပ်စာ (the exact farm address) is required.");
        }
        if (offerRepository.existsByBuyRequestIdAndFarmerIdAndStatus(requestId, farmerId, OfferStatus.PENDING)) {
            throw new InvalidRequestStateException("You already have a pending offer on this buy post.");
        }

        User farmer = userRepository.findById(farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + farmerId + " was not found."));

        if (StringUtils.hasText(request.message())) {
            contentModerationService.moderate(farmer, request.message());
        }

        // A ကြက်ခြံ is mandatory. Having the FARMER role is not enough to sell:
        // an account with no started batch has no birds, and an offer without a
        // batch has no stock to validate against, no farm name to carry onto the
        // buyer's order, and nothing for the accepted order to deduct from.
        if (request.batchId() == null) {
            boolean hasAnySellableFarm = batchRepository.findByFarmerIdOrderByCreatedDateDesc(farmerId).stream()
                    .anyMatch(b -> b.getStatus() == BatchStatus.ACTIVE
                            && Boolean.TRUE.equals(b.getIsStarted())
                            && batchAvailabilityService.sellableCount(b) > 0);
            throw new InvalidRequestStateException(hasAnySellableFarm
                    ? "ကမ်းလှမ်းချက် မပေးပို့မီ ကြက်ခြံ ရွေးချယ်ပါ။"
                    : "ကြက်ခြံ မရှိသေးပါ သို့မဟုတ် ရောင်းရန် ကြက်ကုန်နေပါပြီ။ ကမ်းလှမ်းချက် မပေးပို့နိုင်ပါ။");
        }

        Batch batch = batchRepository.findById(request.batchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + request.batchId() + " was not found."));
        if (!batch.getFarmer().getId().equals(farmerId)) {
            throw new UnauthorizedActionException("Batch " + request.batchId() + " does not belong to you.");
        }
        if (batch.getStatus() != BatchStatus.ACTIVE || !Boolean.TRUE.equals(batch.getIsStarted())) {
            throw new InvalidRequestStateException("Only an active, started batch can be matched to a demand.");
        }
        // Same age gate as the sell-post route. An offer is a promise to hand
        // birds over, so it has to clear the identical bar.
        batchAvailabilityService.requireOldEnoughToSell(batch);

        // The stock gate. sellableCount treats an unknown bird count as 0, so a
        // batch with nothing on record blocks the offer rather than waving it
        // through -- "we don't know how many are in there" must not be a licence
        // to promise birds. Checked at submit time; MarketplaceOrderServiceImpl
        // re-checks at accept time, because stock can move in between.
        int available = batchAvailabilityService.sellableCount(batch);
        if (available <= 0) {
            throw new InvalidRequestStateException(
                    "'" + batchAvailabilityService.displayLabelOf(batch)
                            + "' တွင် ရောင်းရန် ကြက် မကျန်တော့ပါ။ ကမ်းလှမ်းချက် မပေးပို့နိုင်ပါ။");
        }
        if (request.offeredQuantity() > available) {
            throw new InvalidRequestStateException(
                    "'" + batchAvailabilityService.displayLabelOf(batch) + "' တွင် ကြက် "
                            + available + " ကောင်သာ ကျန်ပါသည်။ ကမ်းလှမ်းချက်၌ "
                            + request.offeredQuantity() + " ကောင် ရေးထားသဖြင့် မပေးပို့နိုင်ပါ။");
        }

        // The farmer must have a location and phone on file -- the offer form
        // shows both read-only from the profile, and the buyer needs them to
        // arrange collection. Failing here beats sending a contactless offer.
        if (!StringUtils.hasText(farmer.getLocation()) || !StringUtils.hasText(farmer.getPhoneNumber())) {
            throw new InvalidRequestStateException(
                    "Set your location and phone number in your profile before making an offer.");
        }

        BuyRequestOffer offer = new BuyRequestOffer();
        offer.setBuyRequest(buyRequest);
        offer.setFarmer(farmer);
        offer.setBatch(batch);
        offer.setOfferedPrice(request.offeredPrice());
        offer.setPriceUnit(PriceUnit.PER_VISS); // the form quotes တစ်ပိဿာဈေး
        offer.setOfferedQuantity(request.offeredQuantity());
        offer.setFarmAddress(request.farmAddress().trim());
        offer.setAverageWeight(request.averageWeight());
        offer.setWeightUnit(WeightUnit.VISS); // the form only accepts ပိဿာ
        offer.setMessage(StringUtils.hasText(request.message()) ? request.message().trim() : null);
        // status starts PENDING via the entity default.

        BuyRequestOffer saved = offerRepository.save(offer);
        notificationService.notifyBuyRequestOfferReceived(saved);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BuyRequestOfferResponse> listOffersForRequest(Long userId, Long requestId) {
        BuyRequest buyRequest = buyRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Buy request " + requestId + " was not found."));
        requireOwnerOrAdmin(userId, buyRequest, "view offers on");
        return offerRepository.findByBuyRequestIdOrderByCreatedDateDesc(requestId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<BuyRequestOfferResponse> listMyOffers(Long farmerId) {
        return offerRepository.findByFarmerIdOrderByCreatedDateDesc(farmerId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public BuyRequestOfferResponse acceptOffer(Long buyerId, Long offerId) {
        BuyRequestOffer offer = findOffer(offerId);
        BuyRequest buyRequest = offer.getBuyRequest();
        requireOwner(buyerId, buyRequest, "accept offers on");
        requirePendingOffer(offer);
        if (buyRequest.getDemandStatus() == DemandStatus.FULFILLED) {
            throw new InvalidRequestStateException("Buy request " + buyRequest.getId() + " is already fulfilled.");
        }

        // Row-lock the request itself before summing capacity: two farmers'
        // offers being accepted concurrently on the SAME request must not
        // both read the same "remaining" figure before either writes, or the
        // request could be overcommitted past its target. JPA's persistence
        // context returns the same managed instance already held in
        // `buyRequest` above, so nothing further needs re-reading off it.
        buyRequestRepository.findByIdForUpdate(buyRequest.getId());

        // Partial fulfillment: MULTIPLE offers -- from the same or different
        // farmers -- may be reserved (ACCEPTED, awaiting order confirmation)
        // at once, as long as what they collectively ask for still fits
        // under the request's target quantity. This generalizes the old
        // "only one ACCEPTED offer at a time" rule into a numeric capacity
        // check. Rival offers stay PENDING and the request stays OPEN here
        // regardless -- see this method's javadoc for why the
        // FULFILLED/auto-decline cascade waits for
        // MarketplaceOrderServiceImpl.accept() instead of happening now.
        Integer remaining = remainingCapacity(buyRequest);
        if (remaining != null) {
            int wanted = offer.getOfferedQuantity() != null ? offer.getOfferedQuantity() : 0;
            if (wanted > remaining) {
                throw new InvalidRequestStateException(
                        "Buy request " + buyRequest.getId() + " only has " + remaining
                                + " bird(s) of capacity remaining; this offer is for " + wanted + ".");
            }
        }

        offer.setStatus(OfferStatus.ACCEPTED);
        offer.setRespondedAt(LocalDateTime.now());
        BuyRequestOffer savedOffer = offerRepository.save(offer);

        notificationService.notifyBuyRequestOfferAccepted(savedOffer);
        return toResponse(savedOffer);
    }

    @Override
    public void autoDeclineOtherOffers(BuyRequest buyRequest, Long exceptOfferId) {
        LocalDateTime now = LocalDateTime.now();
        List<BuyRequestOffer> rivals = offerRepository.findByBuyRequestIdAndStatusIn(
                buyRequest.getId(), List.of(OfferStatus.PENDING, OfferStatus.ACCEPTED));
        for (BuyRequestOffer rival : rivals) {
            if (exceptOfferId != null && rival.getId().equals(exceptOfferId)) {
                continue;
            }
            rival.setStatus(OfferStatus.DECLINED);
            rival.setRespondedAt(now);
            offerRepository.save(rival);
            notificationService.notifyBuyRequestOfferDeclined(rival);
        }
    }

    @Override
    public BuyRequestOfferResponse declineOffer(Long buyerId, Long offerId) {
        BuyRequestOffer offer = findOffer(offerId);
        requireOwner(buyerId, offer.getBuyRequest(), "decline offers on");
        requirePendingOffer(offer);

        offer.setStatus(OfferStatus.DECLINED);
        offer.setRespondedAt(LocalDateTime.now());
        BuyRequestOffer saved = offerRepository.save(offer);
        notificationService.notifyBuyRequestOfferDeclined(saved);
        return toResponse(saved);
    }

    @Override
    public BuyRequestOfferResponse withdrawOffer(Long farmerId, Long offerId) {
        BuyRequestOffer offer = findOffer(offerId);
        if (!offer.getFarmer().getId().equals(farmerId)) {
            throw new UnauthorizedActionException("You can only withdraw your own offers.");
        }
        requirePendingOffer(offer);

        offer.setStatus(OfferStatus.WITHDRAWN);
        offer.setRespondedAt(LocalDateTime.now());
        return toResponse(offerRepository.save(offer));
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    // Locked -- every caller is one of the three status transitions below
    // (accept/decline/withdraw), which must not race each other on the same
    // offer. See BuyRequestOfferRepository.findByIdForUpdate.
    private BuyRequestOffer findOffer(Long offerId) {
        return offerRepository.findByIdForUpdate(offerId)
                .orElseThrow(() -> new ResourceNotFoundException("Offer " + offerId + " was not found."));
    }

    private void requireOwner(Long userId, BuyRequest buyRequest, String action) {
        if (!buyRequest.getCreator().getId().equals(userId)) {
            throw new UnauthorizedActionException(
                    "User " + userId + " does not own buy request " + buyRequest.getId() + " and cannot " + action + " it.");
        }
    }

    private void requireOwnerOrAdmin(Long userId, BuyRequest buyRequest, String action) {
        if (buyRequest.getCreator().getId().equals(userId)) {
            return;
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " was not found."));
        if (user.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + userId + " is not allowed to " + action + " buy request " + buyRequest.getId() + ".");
        }
    }

    private void requirePendingOffer(BuyRequestOffer offer) {
        if (offer.getStatus() != OfferStatus.PENDING) {
            throw new InvalidRequestStateException(
                    "Offer " + offer.getId() + " has already been " + offer.getStatus() + ".");
        }
    }

    // Birds still needed on this request right now: target minus already-
    // CONFIRMED orders minus other offers currently ACCEPTED-but-unconfirmed
    // (each of which is guaranteed, by this same check having run when IT was
    // accepted, to still fit within the target). Null if the request has no
    // target quantity at all -- see BuyRequest.quantity's nullable column.
    // Shared by submitOffer() (so a farmer is told up front, not after
    // already being congratulated) and acceptOffer() (the authoritative
    // check, since stock/capacity can move between submit and accept).
    private Integer remainingCapacity(BuyRequest buyRequest) {
        Integer target = buyRequest.getQuantity();
        if (target == null) {
            return null;
        }
        int confirmed = orderRepository.sumAcceptedQuantityByBuyRequestId(buyRequest.getId());
        int reserved = offerRepository.sumOfferedQuantityByBuyRequestIdAndStatus(
                buyRequest.getId(), OfferStatus.ACCEPTED);
        return target - confirmed - reserved;
    }

    private BuyRequestOfferResponse toResponse(BuyRequestOffer offer) {
        User farmer = offer.getFarmer();
        Batch batch = offer.getBatch();

        // Priced with the same rule the resulting order will use, so the
        // buyer's checkout can never quote a different figure. Legacy offers
        // (submitted before price/weight were mandatory) simply have no
        // total; the UI shows "-" and the checkout refuses them.
        BigDecimal total = null;
        if (offer.getOfferedPrice() != null && offer.getOfferedQuantity() != null) {
            try {
                total = MarketplacePricing.computeTotal(
                        offer.getOfferedPrice(),
                        offer.getPriceUnit() != null ? offer.getPriceUnit() : PriceUnit.PER_VISS,
                        offer.getAverageWeight(),
                        offer.getWeightUnit() != null ? offer.getWeightUnit() : WeightUnit.VISS,
                        offer.getOfferedQuantity());
            } catch (InvalidRequestStateException ex) {
                total = null;
            }
        }

        return new BuyRequestOfferResponse(
                offer.getId(),
                offer.getBuyRequest().getId(),
                offer.getBuyRequest().getTitle(),
                farmer.getId(),
                farmer.getUsername(),
                farmer.getProfileImageUrl(),
                farmer.getLocation(),
                farmer.getPhoneNumber(),
                batch != null ? batch.getId() : null,
                batch != null ? batch.getBatchName() : null,
                offer.getFarmAddress(),
                offer.getOfferedPrice(),
                offer.getPriceUnit(),
                offer.getOfferedQuantity(),
                offer.getAverageWeight(),
                offer.getWeightUnit(),
                total,
                offer.getMessage(),
                offer.getStatus(),
                userPaymentMethodService.listForUser(farmer.getId()),
                offer.getRespondedAt(),
                offer.getCreatedDate()
        );
    }
}
