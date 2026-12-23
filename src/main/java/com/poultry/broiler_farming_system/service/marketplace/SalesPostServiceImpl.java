// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/marketplace/SalesPostServiceImpl.java
//
// CHANGES:
//   P0  listPosts() now drops posts whose backing batch is no longer a live
//       run. A post on a batch completed at day 50 used to stay on the public
//       feed forever with stock still on it.
//   P1  createPost() now takes BatchRepository.findByIdForUpdate on the batch
//       before reading sellableCount, so two posts submitted at the same
//       instant cannot both claim the same birds.
//   P2  The post photo is now stored only after every validation has passed,
//       so a rejected post no longer leaves an orphan file on disk.
//
// UNCHANGED: everything else, including the admin approve/reject/delete paths
// and both response mappers.
// ============================================================================
package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.dto.marketplace.AdminSalesPostResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateSalesPostRequest;
import com.poultry.broiler_farming_system.dto.marketplace.RejectPostRequest;
import com.poultry.broiler_farming_system.dto.marketplace.SalesPostResponse;
import com.poultry.broiler_farming_system.dto.marketplace.SellableBatchResponse;
import com.poultry.broiler_farming_system.dto.user.PaymentMethodResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.Farm;
import com.poultry.broiler_farming_system.entity.SalesPost;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.DailyLogRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.SalesPostRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.moderation.ContentModerationService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import com.poultry.broiler_farming_system.service.storage.FileStorageService;
import com.poultry.broiler_farming_system.service.user.UserPaymentMethodService;
import com.poultry.broiler_farming_system.util.PhoneNumbers;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class SalesPostServiceImpl implements SalesPostService {

    // Upper bound on listRecentPendingForAdmin so a caller-supplied ?limit=
    // can never turn the dashboard preview into a full-queue read.
    private static final int MAX_RECENT_PENDING_LIMIT = 50;

    // The platform is wholesale/bulk only -- mirrors
    // MarketplaceOrderServiceImpl.MIN_ORDER_QUANTITY. A post listing fewer
    // birds than the minimum order quantity could never be ordered against
    // anyway, so it's rejected at creation rather than left to sit unsellable.
    private static final int MIN_POST_QUANTITY = 100;

    private final SalesPostRepository salesPostRepository;
    private final UserRepository userRepository;
    private final BatchRepository batchRepository;
    private final DailyLogRepository dailyLogRepository;
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final ContentModerationService contentModerationService;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    private final UserPaymentMethodService userPaymentMethodService;
    private final BatchAvailabilityService batchAvailabilityService;

    @Override
    @Transactional(readOnly = true)
    public List<SellableBatchResponse> listSellableBatches(Long creatorId) {
        return batchRepository.findByFarmerIdOrderByCreatedDateDesc(creatorId).stream()
                // Under selling age is filtered out rather than shown greyed:
                // the picker's job is to offer only what create() will accept,
                // and the two are gated on the same method.
                .filter(batchAvailabilityService::isSellable)
                .filter(batchAvailabilityService::isOldEnoughToSell)
                .map(b -> new SellableBatchResponse(
                        b.getId(),
                        StringUtils.hasText(b.getBatchName()) ? b.getBatchName() : ("Batch #" + b.getBatchNumber()),
                        batchAvailabilityService.deliverableCount(b),
                        availableCount(b),
                        b.getFarm() != null ? b.getFarm().getRegion() : null,
                        batchAvailabilityService.formatFarmAddress(b.getFarm())))
                .toList();
    }

    // Delegates to BatchAvailabilityService so the sell-post route and the
    // offer route cannot disagree about how many birds a ကြက်ခြံ still has --
    // see that class for why the accepted-order deduction is computed rather
    // than written back into the farmer's daily logs.
    private Integer availableCount(Batch batch) {
        return batchAvailabilityService.availableCount(batch);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentMethodResponse> listSellerPaymentMethods(Long postId) {
        SalesPost post = findPost(postId);
        return userPaymentMethodService.listForUser(post.getCreator().getId());
    }

    @Override
    public SalesPostResponse createPost(Long creatorId, CreateSalesPostRequest request, MultipartFile photo) {
        if (!StringUtils.hasText(request.title())) {
            throw new IllegalArgumentException("title is required.");
        }
        if (!StringUtils.hasText(request.description())) {
            throw new IllegalArgumentException("description is required.");
        }
        if (request.price() == null || request.price().signum() < 0) {
            throw new IllegalArgumentException("price is required and must not be negative.");
        }
        if (request.quantity() == null || request.quantity() <= 0) {
            throw new IllegalArgumentException("quantity is required and must be greater than zero.");
        }
        if (request.quantity() < MIN_POST_QUANTITY) {
            throw new IllegalArgumentException("Minimum post quantity is " + MIN_POST_QUANTITY + " birds.");
        }
        if (request.batchId() == null) {
            throw new IllegalArgumentException("a farm/batch must be selected.");
        }
        if (!StringUtils.hasText(request.location())) {
            throw new IllegalArgumentException("location is required.");
        }
        if (photo == null || photo.isEmpty()) {
            throw new IllegalArgumentException("A photo of the farm/chickens is required.");
        }
        // Buyers ring this number straight off the post, so it gets the same
        // rules as the profile phone it is pre-filled from -- see PhoneNumbers.
        // Checked here rather than by an annotation because this DTO binds from
        // multipart/form-data, whose BindException has no error handler.
        PhoneNumbers.require(request.contactPhone());
        if (request.averageWeight() != null && request.averageWeight().signum() < 0) {
            throw new IllegalArgumentException("average weight must not be negative.");
        }
        // A per-viss price is meaningless to a buyer without an average bird
        // weight -- and MarketplaceOrderServiceImpl.computeTotal has no way to
        // price an order against such a post. Required here so the gap can
        // only ever exist on posts predating this rule.
        PriceUnit requestedPriceUnit = request.priceUnit() != null ? request.priceUnit() : PriceUnit.PER_VISS;
        if (requestedPriceUnit == PriceUnit.PER_VISS
                && (request.averageWeight() == null || request.averageWeight().signum() <= 0)) {
            throw new IllegalArgumentException(
                    "An average bird weight is required when the price is quoted per viss.");
        }

        User creator = userRepository.findById(creatorId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + creatorId + " was not found."));
        // NOTE: the old requirePostingPrivilege() fee/posting-extension gate
        // has been removed entirely -- any authenticated Poultry Farmer can
        // submit a post now. Visibility is controlled by admin approval
        // (status starts PENDING below) instead of payment.

        // The seller must own the batch, it must be an active/started batch,
        // and the post quantity cannot exceed the batch's available birds.
        //
        // LOCKED read. Creating a post RESERVES birds (sumLiveQuantityByBatchId
        // counts PENDING and APPROVED posts), so this is a read-then-write on
        // the same shared state every other sell route touches. Two posts
        // submitted at the same instant both used to read "100 available", both
        // pass, and both commit -- 200 birds listed out of a 100-bird flock.
        // See BatchRepository.findByIdForUpdate for the lock-ordering rule.
        Batch batch = batchRepository.findByIdForUpdate(request.batchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + request.batchId() + " was not found."));
        if (!batch.getFarmer().getId().equals(creatorId)) {
            throw new UnauthorizedActionException("Batch " + request.batchId() + " does not belong to you.");
        }
        if (!batchAvailabilityService.isSellable(batch)) {
            throw new InvalidRequestStateException("Only an active, started batch can back a sell post.");
        }
        // Age gate, before the stock gate: birds that exist but are not grown
        // yet must not be listed. Enforced here as well as hidden from
        // listSellableBatches() below, because the batchId arrives in the
        // request body -- a stale page or a direct API call can name a batch
        // the picker never offered.
        batchAvailabilityService.requireOldEnoughToSell(batch);
        // sellableCount, not availableCount: the old check was
        // `available != null && quantity > available`, which let a batch with
        // NO bird count on record through unchecked -- "we don't know how many
        // are in there" is not a licence to list birds. sellableCount folds
        // unknown to 0 and blocks it, matching the offer route's gate exactly.
        //
        // The number this compares against now also reserves the seller's other
        // live posts, their open offers and any farm-gate sales, so a second
        // post can no longer re-list birds the first one already claimed.
        int available = batchAvailabilityService.sellableCount(batch);
        if (available <= 0) {
            throw new InvalidRequestStateException(
                    "'" + batchAvailabilityService.displayLabelOf(batch)
                            + "' တွင် ရောင်းရန် ကြက် မကျန်တော့ပါ။ ကြော်ငြာ မတင်နိုင်ပါ။");
        }
        if (request.quantity() > available) {
            throw new IllegalArgumentException(
                    "Post quantity (" + request.quantity() + ") exceeds the batch's available birds (" + available + ").");
        }

        contentModerationService.moderate(creator, request.title());
        contentModerationService.moderate(creator, request.description());

        SalesPost post = new SalesPost();
        post.setCreator(creator);
        post.setTitle(request.title().trim());
        post.setDescription(request.description().trim());
        post.setPrice(request.price());
        post.setPriceUnit(request.priceUnit() != null ? request.priceUnit() : PriceUnit.PER_VISS);
        post.setQuantity(request.quantity());
        post.setBatch(batch);
        post.setFarmAddress(StringUtils.hasText(request.farmAddress()) ? request.farmAddress().trim() : null);
        post.setAverageWeight(request.averageWeight());
        post.setWeightUnit(request.weightUnit() != null ? request.weightUnit() : WeightUnit.VISS);
        post.setLocation(request.location().trim());
        post.setContactPhone(PhoneNumbers.normalize(request.contactPhone()));

        // Stored LAST, once nothing else can reject this post. The upload lands
        // on the filesystem, which no transaction rolls back, so a failure
        // after this point leaves an orphan file. store() itself validates the
        // file is an image type.
        post.setPhotoUrl(fileStorageService.store(photo, "sales-post-photos", "post"));
        // status starts PENDING via the entity's own field default.

        SalesPost saved = salesPostRepository.save(post);
        return toResponse(saved);
    }

    /**
     * The public marketplace feed.
     *
     * <h2>Why the batch is filtered here too</h2>
     *
     * <p>Approved-and-not-sold-out was never a sufficient test. A post's
     * quantity only moves when an order is ACCEPTED against that specific post,
     * so a batch that ended some other way -- reaching day 50, or being sold
     * out through a different channel -- left this post APPROVED with its
     * original stock intact, and it stayed on the feed indefinitely. Buyers
     * ordered from it; sellers could accept.
     *
     * <p>{@code BatchAvailabilityService.retireListings} now zeroes these posts
     * at cycle end, which handles the normal case. This filter is the second
     * line: a batch completed while the app was down never went through that
     * sweep, and its posts would otherwise reappear on the feed at the next
     * restart. Both halves are needed.
     *
     * <p>Filtered and mapped through {@link #effectiveQuantity(SalesPost)}, not
     * the post's raw {@code quantity} column -- see that method for why a post
     * can otherwise sit on the feed advertising far more birds than the batch
     * still physically has.
     *
     * <p>A post with no batch at all is left visible -- those predate the
     * batch/post linkage and there is nothing to test them against.
     */
    @Override
    @Transactional(readOnly = true)
    public List<SalesPostResponse> listPosts() {
        // Shared across every post mapped below so two live posts on the SAME
        // batch split one pool instead of each independently reading the
        // batch's full deliverableCount -- see allocateEffectiveQuantities().
        Map<Long, Map<Long, Integer>> allocationCache = new HashMap<>();
        return salesPostRepository.findByStatusOrderByCreatedDateDesc(PostStatus.APPROVED).stream()
                // Not sold out. A null effective quantity (legacy posts created
                // before batch/stock linkage) is treated as still available.
                .filter(p -> {
                    Integer q = effectiveQuantity(p, allocationCache);
                    return q == null || q > 0;
                })
                // ...and the run behind it is still live.
                .filter(p -> p.getBatch() == null || batchAvailabilityService.isSellable(p.getBatch()))
                .map(p -> toResponse(p, allocationCache))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SalesPostResponse> listMine(Long creatorId) {
        Map<Long, Map<Long, Integer>> allocationCache = new HashMap<>();
        return salesPostRepository.findByCreatorIdOrderByCreatedDateDesc(creatorId).stream()
                .map(p -> toResponse(p, allocationCache))
                .toList();
    }

    @Override
    public SalesPostResponse closePost(Long creatorId, Long postId) {
        SalesPost post = findPost(postId);
        if (!post.getCreator().getId().equals(creatorId)) {
            throw new UnauthorizedActionException("Sales post " + postId + " does not belong to you.");
        }
        if (post.getStatus() != PostStatus.APPROVED) {
            throw new InvalidRequestStateException(
                    "Sales post " + postId + " is not a live listing (" + post.getStatus() + ").");
        }
        // Null quantity (a legacy post predating batch/stock linkage) is still
        // "live" by listPosts()'s own convention, so closing it has to fall
        // through to zero rather than being refused. Only an already-zeroed
        // post -- sold out or previously closed -- is rejected as redundant.
        if (post.getQuantity() != null && post.getQuantity() <= 0) {
            throw new InvalidRequestStateException("Sales post " + postId + " is already closed.");
        }

        post.setQuantity(0);
        return toResponse(salesPostRepository.save(post));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminSalesPostResponse> listAllForAdmin() {
        return salesPostRepository.findAllByOrderByCreatedDateDesc().stream()
                .map(this::toAdminResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminSalesPostResponse> listPendingForAdmin() {
        return salesPostRepository.findByStatusOrderByCreatedDateAsc(PostStatus.PENDING).stream()
                .map(this::toAdminResponse)
                .toList();
    }

    @Override
    public List<AdminSalesPostResponse> listRecentPendingForAdmin(int limit) {
        if (limit <= 0) {
            return List.of();
        }
        return salesPostRepository
                .findByStatusOrderByCreatedDateDesc(PostStatus.PENDING,
                        PageRequest.of(0, Math.min(limit, MAX_RECENT_PENDING_LIMIT)))
                .stream()
                .map(this::toAdminResponse)
                .toList();
    }

    @Override
    public long countPendingForAdmin() {
        return salesPostRepository.countByStatus(PostStatus.PENDING);
    }

    @Override
    public AdminSalesPostResponse approve(Long adminId, Long postId) {
        User admin = requireAdmin(adminId, "approve");
        SalesPost post = findPost(postId);
        requirePending(post);

        post.setStatus(PostStatus.APPROVED);
        post.setReviewedByAdmin(admin);
        post.setReviewedAt(LocalDateTime.now());
        post.setRejectionReason(null);

        SalesPost saved = salesPostRepository.save(post);
        notificationService.notifySalesPostApproved(saved);
        return toAdminResponse(saved);
    }

    @Override
    public AdminSalesPostResponse reject(Long adminId, Long postId, RejectPostRequest request) {
        User admin = requireAdmin(adminId, "reject");
        SalesPost post = findPost(postId);
        requirePending(post);

        post.setStatus(PostStatus.REJECTED);
        post.setReviewedByAdmin(admin);
        post.setReviewedAt(LocalDateTime.now());
        post.setRejectionReason(request != null && StringUtils.hasText(request.reason())
                ? request.reason().trim() : null);

        SalesPost saved = salesPostRepository.save(post);
        notificationService.notifySalesPostRejected(saved);
        return toAdminResponse(saved);
    }

    @Override
    public void deleteByAdmin(Long adminId, Long postId, String reason) {
        SalesPost post = salesPostRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Sales post " + postId + " was not found."));

        // Orders reference the post by a real FK, so they have to go first --
        // this is a hard delete, not a soft one.
        marketplaceOrderRepository.deleteBySalesPostId(postId);
        salesPostRepository.delete(post);
    }

    private User requireAdmin(Long adminId, String action) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user " + adminId + " was not found."));
        // SecurityConfig already restricts "/api/v1/admin/**" to ROLE_ADMIN;
        // this is a cheap defense-in-depth re-check, not the primary gate.
        if (admin.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + admin.getId() + " is not an Admin and cannot " + action + " sales posts.");
        }
        return admin;
    }

    private SalesPost findPost(Long postId) {
        return salesPostRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Sales post " + postId + " was not found."));
    }

    private void requirePending(SalesPost post) {
        if (post.getStatus() != PostStatus.PENDING) {
            throw new InvalidRequestStateException(
                    "Sales post " + post.getId() + " has already been " + post.getStatus() + ".");
        }
    }

    /**
     * ကြက်ခြံအမည် for a post's batch, or null when there is nothing to name.
     *
     * <p>The farm's own name wins over {@code batch.batchName}: BatchService
     * copies the farm name onto the batch at creation, so that copy is stale
     * on any farm renamed since. The copy is still the better fallback than
     * nothing for a legacy batch whose {@code farm} is null (the column is
     * nullable for rows that predate farms).
     *
     * <p>Safe to call inside the read-only list methods -- both associations
     * are LAZY and this runs while their session is still open.
     */
    private String resolveFarmName(Batch batch) {
        if (batch == null) {
            return null;
        }
        Farm farm = batch.getFarm();
        if (farm != null && StringUtils.hasText(farm.getFarmName())) {
            return farm.getFarmName();
        }
        return StringUtils.hasText(batch.getBatchName()) ? batch.getBatchName() : null;
    }

    /**
     * The post's quantity as it should be DISPLAYED and VALIDATED against --
     * never more than the batch's true, current
     * {@link BatchAvailabilityService#deliverableCount(Batch)}.
     *
     * <h2>The gap this closes</h2>
     *
     * <p>{@code post.quantity} is a snapshot the farmer set when they created
     * the post, and the ONLY thing that ever moves it afterwards is an
     * ACCEPTED order against THIS post
     * ({@code MarketplaceOrderServiceImpl.accept()}). A farm-gate sale, birds
     * lost to mortality, or an order accepted against a DIFFERENT post on the
     * same batch shrink the batch's real stock without ever touching it. So a
     * post created for 1500 birds on a 2000-bird batch still read "1500"
     * after farm-gate sales had taken all but 100 of the physical flock --
     * the batch's own pickers and profit page had already been fixed to show
     * the true, live number ({@code remainingCount} / {@code deliverableCount}
     * elsewhere in this codebase); this was the one place still trusting the
     * stale per-post counter.
     *
     * <p>{@code closeListingsIfSoldOut} already zeroes every live post when a
     * batch reaches EXACTLY zero deliverable, but a batch that dropped to 100
     * (not zero) never triggers that all-or-nothing sweep -- this is the
     * continuous version of the same idea, applied at read time instead of
     * only at the sold-out boundary.
     *
     * <p>Only ever caps DOWN, never up: the post's own quantity is still the
     * ceiling (it is what the farmer chose to advertise), deliverableCount is
     * only used to catch it overstating what the batch actually has left.
     *
     * <h2>Why capping a post against the batch's FULL deliverableCount is
     * still not enough</h2>
     *
     * <p>A batch can carry more than one live post at once (two APPROVED
     * posts, or one PENDING behind an already-APPROVED one). Capping each
     * post independently at deliverableCount lets every live post on that
     * batch show the WHOLE remaining pool at the same time: a batch down to
     * 400 deliverable birds with a 400-bird post and a 100-bird post showed
     * "400" and "100" side by side -- 500 combined -- when only 400 birds
     * exist. {@link #allocateEffectiveQuantities(Long, int)} fixes this by
     * splitting the one shared pool across a batch's live posts, oldest
     * first, so the SUM across them can never exceed deliverableCount.
     *
     * @return null for a legacy post with no quantity tracking at all, same
     *         as {@code post.getQuantity()} would have.
     */
    private Integer effectiveQuantity(SalesPost post, Map<Long, Map<Long, Integer>> allocationCache) {
        Integer raw = post.getQuantity();
        if (raw == null) return null;
        Batch batch = post.getBatch();
        if (batch == null) return raw;

        // Only a LIVE post (PENDING/APPROVED, quantity > 0 -- the same test
        // SalesPostRepository.findLiveByBatchId uses) competes for the shared
        // pool. A post already closed/rejected/sold-out just reports its own
        // number rather than being folded into -- or stealing from -- another
        // live post's allocation.
        boolean isLive = raw > 0
                && (post.getStatus() == PostStatus.PENDING || post.getStatus() == PostStatus.APPROVED);
        if (!isLive) return raw;

        Map<Long, Integer> perBatch = allocationCache.computeIfAbsent(batch.getId(),
                id -> allocateEffectiveQuantities(id, batchAvailabilityService.deliverableCount(batch)));
        Integer allocated = perBatch.get(post.getId());
        // Falls back to the old per-post cap only if the post somehow is not
        // in its own batch's live set (should not happen given the isLive
        // check above used the identical predicate as the query).
        return allocated != null ? allocated : Math.min(raw, batchAvailabilityService.deliverableCount(batch));
    }

    /** Convenience for the single-post call sites (create, close): no siblings to share a cache with. */
    private Integer effectiveQuantity(SalesPost post) {
        return effectiveQuantity(post, new HashMap<>());
    }

    /**
     * Splits {@code deliverablePool} birds across every currently-live post on
     * {@code batchId}, oldest post first, so the sum of what is handed out
     * never exceeds the pool. See {@link #effectiveQuantity(SalesPost, Map)}
     * for why a per-post cap alone is not enough.
     *
     * <p>"Oldest first" is a display convention only -- it does not reserve
     * anything at the database level. Whichever post's order is actually
     * ACCEPTED first is the one that truly consumes the batch's stock (via
     * {@code MarketplaceOrderServiceImpl.accept()}'s own
     * {@code deliverableCount} re-check under the batch lock); this
     * allocation just keeps the DISPLAYED numbers honest between now and
     * whenever that happens, by never advertising the same bird twice.
     */
    private Map<Long, Integer> allocateEffectiveQuantities(Long batchId, int deliverablePool) {
        List<SalesPost> livePosts = salesPostRepository.findLiveByBatchId(batchId);
        livePosts.sort(Comparator
                .comparing(SalesPost::getCreatedDate, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(SalesPost::getId, Comparator.nullsLast(Comparator.naturalOrder())));

        Map<Long, Integer> allocation = new HashMap<>();
        int poolLeft = Math.max(0, deliverablePool);
        for (SalesPost p : livePosts) {
            Integer raw = p.getQuantity();
            if (raw == null) continue;
            int share = Math.max(0, Math.min(raw, poolLeft));
            allocation.put(p.getId(), share);
            poolLeft -= share;
        }
        return allocation;
    }

    private SalesPostResponse toResponse(SalesPost post) {
        return toResponse(post, new HashMap<>());
    }

    private SalesPostResponse toResponse(SalesPost post, Map<Long, Map<Long, Integer>> allocationCache) {
        User creator = post.getCreator();
        Batch batch = post.getBatch();
        return new SalesPostResponse(
                post.getId(),
                creator.getId(),
                creator.getUsername(),
                creator.getProfileImageUrl(),
                post.getTitle(),
                post.getDescription(),
                post.getPrice(),
                post.getPriceUnit(),
                effectiveQuantity(post, allocationCache),
                batch != null ? batch.getId() : null,
                batch != null ? batch.getBatchName() : null,
                resolveFarmName(batch),
                post.getFarmAddress(),
                post.getAverageWeight(),
                post.getWeightUnit(),
                post.getLocation(),
                post.getPhotoUrl(),
                post.getContactPhone(),
                post.getStatus(),
                post.getRejectionReason(),
                post.getCreatedDate()
        );
    }

    private AdminSalesPostResponse toAdminResponse(SalesPost post) {
        User creator = post.getCreator();
        return new AdminSalesPostResponse(
                post.getId(),
                creator.getId(),
                creator.getUsername(),
                creator.getProfileImageUrl(),
                creator.getIsBanned(),
                creator.getIsFlaggedForReview(),
                post.getTitle(),
                post.getDescription(),
                post.getPrice(),
                post.getPriceUnit(),
                post.getQuantity(),
                post.getAverageWeight(),
                post.getWeightUnit(),
                post.getLocation(),
                post.getFarmAddress(),
                post.getPhotoUrl(),
                post.getContactPhone(),
                post.getStatus(),
                post.getRejectionReason(),
                post.getReviewedByAdmin() != null ? post.getReviewedByAdmin().getId() : null,
                post.getReviewedAt(),
                post.getCreatedDate()
        );
    }
}
