package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.dto.marketplace.AdminBuyRequestResponse;
import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateBuyRequestRequest;
import com.poultry.broiler_farming_system.dto.marketplace.RejectPostRequest;
import com.poultry.broiler_farming_system.entity.BuyRequest;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.DemandStatus;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BuyRequestOfferRepository;
import com.poultry.broiler_farming_system.repository.BuyRequestRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.moderation.ContentModerationService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import com.poultry.broiler_farming_system.service.storage.FileStorageService;
import com.poultry.broiler_farming_system.util.PhoneNumbers;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BuyRequestServiceImpl implements BuyRequestService {

    // Upper bound on listRecentPendingForAdmin so a caller-supplied ?limit=
    // can never turn the dashboard preview into a full-queue read.
    private static final int MAX_RECENT_PENDING_LIMIT = 50;

    private final BuyRequestRepository buyRequestRepository;
    private final BuyRequestOfferRepository buyRequestOfferRepository;
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final UserRepository userRepository;
    private final ContentModerationService contentModerationService;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    // Only touched by markFulfilled() below, to auto-decline every live offer
    // on a post the buyer just marked complete by hand -- see
    // BuyRequestOfferService.autoDeclineOtherOffers's javadoc for why this is
    // the same cascade MarketplaceOrderServiceImpl.accept() runs when a post
    // is completed automatically instead.
    private final BuyRequestOfferService buyRequestOfferService;

    @Override
    public BuyRequestResponse createRequest(Long creatorId, CreateBuyRequestRequest request, MultipartFile photo) {
        // The form asks for these two and nothing else, so they are the two
        // that are validated as present.
        if (request.quantity() == null || request.quantity() <= 0) {
            throw new IllegalArgumentException("လိုချင်သော အကောင်အရေအတွက် is required and must be greater than zero.");
        }
        if (request.targetPrice() == null || request.targetPrice().signum() <= 0) {
            throw new IllegalArgumentException("ခြံဖမ်းဈေး is required and must be greater than zero.");
        }
        // Auto-filled read-only from the buyer's profile -- an empty one means
        // the profile itself is incomplete.
        if (!StringUtils.hasText(request.location())) {
            throw new IllegalArgumentException("location is required.");
        }
        // Sellers ring this number straight off the request, so it gets the same
        // rules as the profile phone it is pre-filled from -- see PhoneNumbers.
        // Checked here rather than by an annotation because this DTO binds from
        // multipart/form-data, whose BindException has no error handler.
        PhoneNumbers.require(request.contactPhone());

        // title/description are no longer collected by the form. Composing
        // them here rather than in the browser means a post is well-formed
        // however it was submitted -- the client cannot forget to synthesize
        // text the user was never shown.
        String description = StringUtils.hasText(request.description())
                ? request.description().trim()
                : composeDescription(request);
        String title = StringUtils.hasText(request.title())
                ? request.title().trim()
                : composeTitle(request);

        User creator = userRepository.findById(creatorId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + creatorId + " was not found."));

        contentModerationService.moderate(creator, title);
        contentModerationService.moderate(creator, description);

        // Photo is optional for Buy Requests -- the current Buy Request
        // form has no photo field. store() itself validates the file is an
        // image type when one is provided.
        String photoUrl = (photo != null && !photo.isEmpty())
                ? fileStorageService.store(photo, "buy-request-photos", "request")
                : null;

        BuyRequest buyRequest = new BuyRequest();
        buyRequest.setCreator(creator);
        buyRequest.setTitle(title);
        buyRequest.setDescription(description);
        buyRequest.setQuantity(request.quantity());
        buyRequest.setTargetPrice(request.targetPrice());
        // sizeWeight and requiredDate are no longer collected by the form, so
        // they stay null on new posts. The columns remain for the posts that
        // already carry values.
        buyRequest.setLocation(request.location().trim());
        buyRequest.setPhotoUrl(photoUrl);
        buyRequest.setContactPhone(PhoneNumbers.normalize(request.contactPhone()));
        // status starts PENDING and demandStatus OPEN via the entity's field defaults.

        BuyRequest saved = buyRequestRepository.save(buyRequest);
        return toResponse(saved);
    }

    // The form collects only a quantity and a farm-gate price, so those are
    // what the post's own text is built from. Myanmar, because every buyer
    // reading the marketplace feed sees it.
    private String composeTitle(CreateBuyRequestRequest request) {
        return "ကြက် " + request.quantity() + " ကောင် ဝယ်လိုပါသည်";
    }

    private String composeDescription(CreateBuyRequestRequest request) {
        return "ကြက် " + request.quantity() + " ကောင် ဝယ်ယူလိုပါသည်။ ခြံဖမ်းဈေး တစ်ပိဿာ "
                + request.targetPrice().stripTrailingZeros().toPlainString() + " ကျပ်။";
    }

    @Override
    @Transactional(readOnly = true)
    public List<BuyRequestResponse> listRequests() {
        return buyRequestRepository
                .findByStatusAndDemandStatusOrderByCreatedDateDesc(PostStatus.APPROVED, DemandStatus.OPEN).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<BuyRequestResponse> listMine(Long creatorId) {
        return buyRequestRepository.findAllByOrderByCreatedDateDesc().stream()
                .filter(r -> r.getCreator().getId().equals(creatorId))
                .map(this::toResponse)
                .toList();
    }

    @Override
    public BuyRequestResponse markFulfilled(Long userId, Long requestId) {
        BuyRequest buyRequest = findRequest(requestId);
        if (!buyRequest.getCreator().getId().equals(userId)) {
            throw new UnauthorizedActionException(
                    "User " + userId + " does not own buy request " + requestId + " and cannot mark it fulfilled.");
        }
        if (buyRequest.getStatus() != PostStatus.APPROVED) {
            throw new InvalidRequestStateException(
                    "Buy request " + requestId + " is not approved yet and cannot be marked fulfilled.");
        }
        if (buyRequest.getDemandStatus() == DemandStatus.FULFILLED) {
            throw new InvalidRequestStateException("Buy request " + requestId + " is already fulfilled.");
        }

        buyRequest.setDemandStatus(DemandStatus.FULFILLED);
        buyRequest.setFulfilledAt(LocalDateTime.now());
        BuyRequest saved = buyRequestRepository.save(buyRequest);

        // Requirement: marking a post complete -- manually, here, same as
        // automatically when MarketplaceOrderServiceImpl.accept() confirms an
        // offer-backed order -- rejects every offer still capable of turning
        // into a deal (PENDING or ACCEPTED-but-unconfirmed). exceptOfferId is
        // null: a manual completion has no "winning" offer to spare, unlike the
        // automatic path which keeps the one that just won.
        buyRequestOfferService.autoDeclineOtherOffers(saved, null);

        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminBuyRequestResponse> listAllForAdmin() {
        return buyRequestRepository.findAllByOrderByCreatedDateDesc().stream()
                .map(this::toAdminResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminBuyRequestResponse> listPendingForAdmin() {
        return buyRequestRepository.findByStatusOrderByCreatedDateAsc(PostStatus.PENDING).stream()
                .map(this::toAdminResponse)
                .toList();
    }

    @Override
    public List<AdminBuyRequestResponse> listRecentPendingForAdmin(int limit) {
        if (limit <= 0) {
            return List.of();
        }
        return buyRequestRepository
                .findByStatusOrderByCreatedDateDesc(PostStatus.PENDING,
                        PageRequest.of(0, Math.min(limit, MAX_RECENT_PENDING_LIMIT)))
                .stream()
                .map(this::toAdminResponse)
                .toList();
    }

    @Override
    public long countPendingForAdmin() {
        return buyRequestRepository.countByStatus(PostStatus.PENDING);
    }

    @Override
    public AdminBuyRequestResponse approve(Long adminId, Long requestId) {
        User admin = requireAdmin(adminId, "approve");
        BuyRequest buyRequest = findRequest(requestId);
        requirePending(buyRequest);

        buyRequest.setStatus(PostStatus.APPROVED);
        buyRequest.setReviewedByAdmin(admin);
        buyRequest.setReviewedAt(LocalDateTime.now());
        buyRequest.setRejectionReason(null);

        BuyRequest saved = buyRequestRepository.save(buyRequest);
        notificationService.notifyBuyRequestApproved(saved);
        return toAdminResponse(saved);
    }

    @Override
    public AdminBuyRequestResponse reject(Long adminId, Long requestId, RejectPostRequest request) {
        User admin = requireAdmin(adminId, "reject");
        BuyRequest buyRequest = findRequest(requestId);
        requirePending(buyRequest);

        buyRequest.setStatus(PostStatus.REJECTED);
        buyRequest.setReviewedByAdmin(admin);
        buyRequest.setReviewedAt(LocalDateTime.now());
        buyRequest.setRejectionReason(request != null && StringUtils.hasText(request.reason())
                ? request.reason().trim() : null);

        BuyRequest saved = buyRequestRepository.save(buyRequest);
        notificationService.notifyBuyRequestRejected(saved);
        return toAdminResponse(saved);
    }

    @Override
    public void deleteByAdmin(Long adminId, Long requestId, String reason) {
        BuyRequest buyRequest = buyRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Buy request " + requestId + " was not found."));

        // Clear the self-referential winning-offer FK, then remove the offers,
        // before deleting the request itself so no FK constraint is violated.
        buyRequest.setFulfilledWithOffer(null);
        buyRequestRepository.saveAndFlush(buyRequest);
        // Orders FK the offers, so they have to go before the offers do.
        marketplaceOrderRepository.deleteByBuyRequestId(requestId);
        buyRequestOfferRepository.deleteByBuyRequestId(requestId);
        buyRequestRepository.delete(buyRequest);
    }

    private User requireAdmin(Long adminId, String action) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user " + adminId + " was not found."));
        if (admin.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + admin.getId() + " is not an Admin and cannot " + action + " buy requests.");
        }
        return admin;
    }

    private BuyRequest findRequest(Long requestId) {
        return buyRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Buy request " + requestId + " was not found."));
    }

    private void requirePending(BuyRequest buyRequest) {
        if (buyRequest.getStatus() != PostStatus.PENDING) {
            throw new InvalidRequestStateException(
                    "Buy request " + buyRequest.getId() + " has already been " + buyRequest.getStatus() + ".");
        }
    }

    // Birds still needed for this demand post -- see BuyRequest.demandStatus's
    // javadoc on partial fulfillment. Derived, never stored: always
    // recomputed from the same confirmed-order sum
    // MarketplaceOrderServiceImpl.accept() uses to decide FULFILLED, so it can
    // never drift out of sync with the orders it is built from.
    private Integer remainingQuantity(BuyRequest buyRequest) {
        Integer target = buyRequest.getQuantity();
        if (target == null) {
            return null;
        }
        int confirmed = marketplaceOrderRepository.sumAcceptedQuantityByBuyRequestId(buyRequest.getId());
        return Math.max(0, target - confirmed);
    }

    private BuyRequestResponse toResponse(BuyRequest buyRequest) {
        User creator = buyRequest.getCreator();
        return new BuyRequestResponse(
                buyRequest.getId(),
                creator.getId(),
                creator.getUsername(),
                creator.getProfileImageUrl(),
                buyRequest.getTitle(),
                buyRequest.getDescription(),
                buyRequest.getQuantity(),
                remainingQuantity(buyRequest),
                buyRequest.getSizeWeight(),
                buyRequest.getTargetPrice(),
                buyRequest.getRequiredDate(),
                buyRequest.getLocation(),
                buyRequest.getPhotoUrl(),
                buyRequest.getContactPhone(),
                buyRequest.getStatus(),
                buyRequest.getDemandStatus(),
                buyRequest.getFulfilledAt(),
                buyRequestOfferRepository.countByBuyRequestId(buyRequest.getId()),
                buyRequest.getRejectionReason(),
                buyRequest.getCreatedDate()
        );
    }

    private AdminBuyRequestResponse toAdminResponse(BuyRequest buyRequest) {
        User creator = buyRequest.getCreator();
        return new AdminBuyRequestResponse(
                buyRequest.getId(),
                creator.getId(),
                creator.getUsername(),
                creator.getProfileImageUrl(),
                creator.getIsBanned(),
                creator.getIsFlaggedForReview(),
                buyRequest.getTitle(),
                buyRequest.getDescription(),
                buyRequest.getQuantity(),
                remainingQuantity(buyRequest),
                buyRequest.getSizeWeight(),
                buyRequest.getTargetPrice(),
                buyRequest.getRequiredDate(),
                buyRequest.getLocation(),
                buyRequest.getPhotoUrl(),
                buyRequest.getContactPhone(),
                buyRequest.getStatus(),
                buyRequest.getDemandStatus(),
                buyRequest.getFulfilledAt(),
                buyRequestOfferRepository.countByBuyRequestId(buyRequest.getId()),
                buyRequest.getRejectionReason(),
                buyRequest.getReviewedByAdmin() != null ? buyRequest.getReviewedByAdmin().getId() : null,
                buyRequest.getReviewedAt(),
                buyRequest.getCreatedDate()
        );
    }
}