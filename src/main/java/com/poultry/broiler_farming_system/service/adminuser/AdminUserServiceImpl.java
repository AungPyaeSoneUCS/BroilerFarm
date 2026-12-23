package com.poultry.broiler_farming_system.service.adminuser;

import com.poultry.broiler_farming_system.dto.user.AdminUserDetailResponse;
import com.poultry.broiler_farming_system.dto.user.AdminUserFilter;
import com.poultry.broiler_farming_system.dto.user.AdminUserProfileResponse;
import com.poultry.broiler_farming_system.dto.user.AdminUserSummaryResponse;
import com.poultry.broiler_farming_system.dto.user.IssueWarningRequest;
import com.poultry.broiler_farming_system.dto.user.UserWarningResponse;
import com.poultry.broiler_farming_system.dto.warning.AppealResponse;
import com.poultry.broiler_farming_system.entity.Appeal;
import com.poultry.broiler_farming_system.entity.BuyRequest;
import com.poultry.broiler_farming_system.entity.GroupChat;
import com.poultry.broiler_farming_system.entity.PaymentTransaction;
import com.poultry.broiler_farming_system.entity.SalesPost;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.UserWarning;
import com.poultry.broiler_farming_system.entity.enums.PaymentStatus;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.BanRequiresWarningException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.AppealRepository;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.BuyRequestOfferRepository;
import com.poultry.broiler_farming_system.repository.BuyRequestRepository;
import com.poultry.broiler_farming_system.repository.UserPaymentMethodRepository;
import com.poultry.broiler_farming_system.repository.ChatMessageRepository;
import com.poultry.broiler_farming_system.repository.FeedbackTicketRepository;
import com.poultry.broiler_farming_system.repository.GroupChatMemberRepository;
import com.poultry.broiler_farming_system.repository.GroupChatMessageRepository;
import com.poultry.broiler_farming_system.repository.GroupChatRepository;
import com.poultry.broiler_farming_system.repository.PaymentTransactionRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.NotificationRepository;
import com.poultry.broiler_farming_system.repository.SalesPostRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.repository.UserWarningRepository;
import com.poultry.broiler_farming_system.security.OpaqueIdCodec;
import com.poultry.broiler_farming_system.service.farm.FarmService;
import com.poultry.broiler_farming_system.service.feedback.FeedbackTicketService;
import com.poultry.broiler_farming_system.service.license.LicenseService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import com.poultry.broiler_farming_system.service.payment.PaymentTransactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminUserServiceImpl implements AdminUserService {

    private final UserRepository userRepository;
    private final BatchRepository batchRepository;
    private final SalesPostRepository salesPostRepository;
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final BuyRequestRepository buyRequestRepository;
    private final BuyRequestOfferRepository buyRequestOfferRepository;
    private final UserPaymentMethodRepository userPaymentMethodRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final UserWarningRepository userWarningRepository;
    private final AppealRepository appealRepository;
    private final FeedbackTicketRepository feedbackTicketRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final GroupChatRepository groupChatRepository;
    private final GroupChatMemberRepository groupChatMemberRepository;
    private final GroupChatMessageRepository groupChatMessageRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    // Each of these three backs one tab on the admin User Profile page
    // (user-profile-page.js) -- see AdminUserProfileResponse's class javadoc
    // for why the profile view reuses these farmer-facing "listMine" services
    // instead of re-deriving its own mapping for farms/licenses/payments. A
    // farm's batches come along nested inside FarmResponse, so there is no
    // separate BatchService dependency here.
    private final FarmService farmService;
    private final LicenseService licenseService;
    private final PaymentTransactionService paymentTransactionService;
    private final FeedbackTicketService feedbackTicketService;
    private final OpaqueIdCodec opaqueIdCodec;

    @Override
    @Transactional(readOnly = true)
    public Page<AdminUserSummaryResponse> listUsers(AdminUserFilter filter, Pageable pageable) {
        Page<User> page = userRepository.findAll(buildSpecification(filter), pageable);

        // Batched -- one grouped-count query for the whole page instead of one
        // COUNT per row, which matters here since the admin Users page always
        // requests size=200 (client-side tabs/paging; see users-page.js).
        List<Long> ids = page.getContent().stream().map(User::getId).toList();
        Map<Long, Long> warningCounts = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Object[] row : userWarningRepository.countGroupedByRecipientIds(ids)) {
                warningCounts.put((Long) row[0], (Long) row[1]);
            }
        }

        return page.map(user -> toSummaryResponse(user, warningCounts.getOrDefault(user.getId(), 0L)));
    }

    @Override
    @Transactional(readOnly = true)
    public AdminUserDetailResponse getUserDetail(Long userId) {
        User user = getUser(userId);

        long batchCount = batchRepository.countByFarmerId(userId);
        long salesPostCount = salesPostRepository.countByCreatorId(userId);
        long buyRequestCount = buyRequestRepository.countByCreatorId(userId);

        List<PaymentTransaction> payments = paymentTransactionRepository.findByUserIdOrderByTransactionTimestampDesc(userId);
        long pendingCount = payments.stream().filter(p -> p.getStatus() == PaymentStatus.PENDING).count();
        long approvedCount = payments.stream().filter(p -> p.getStatus() == PaymentStatus.APPROVED).count();
        long rejectedCount = payments.stream().filter(p -> p.getStatus() == PaymentStatus.REJECTED).count();
        AdminUserDetailResponse.PaymentHistorySummary paymentHistory = new AdminUserDetailResponse.PaymentHistorySummary(
                payments.size(), pendingCount, approvedCount, rejectedCount);

        List<UserWarningResponse> warnings = userWarningRepository.findByRecipientIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toWarningResponse)
                .toList();

        return new AdminUserDetailResponse(
                user.getId(),
                user.getFullName(),
                user.getUsername(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getLocation(),
                user.getPreferredLanguage(),
                user.getRole(),
                user.getAccountType(),
                user.getIsBanned(),
                user.getIsFlaggedForReview(),
                user.getPostingExtensionExpiry(),
                user.getCreatedDate(),
                batchCount,
                salesPostCount,
                buyRequestCount,
                paymentHistory,
                warnings);
    }

    @Override
    @Transactional(readOnly = true)
    public AdminUserProfileResponse getUserProfile(Long userId) {
        User user = getUser(userId);

        // Both post kinds, merged newest-first. No "Paid Farmer" gate any
        // more: it used to blank this list for guests and unpaid farmers,
        // which meant the one section the profile is now built around was
        // empty for precisely the users whose posts are buy requests.
        List<AdminUserProfileResponse.AdminUserPostSummary> posts = Stream.concat(
                        salesPostRepository.findByCreatorIdOrderByCreatedDateDesc(userId).stream()
                                .map(this::toPostSummary),
                        buyRequestRepository.findByCreatorIdOrderByCreatedDateDesc(userId).stream()
                                .map(this::toPostSummary))
                .sorted(Comparator.comparing(
                        AdminUserProfileResponse.AdminUserPostSummary::createdDate,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();

        List<UserWarningResponse> warnings = userWarningRepository.findByRecipientIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toWarningResponse)
                .toList();

        return new AdminUserProfileResponse(
                user.getId(),
                user.getFullName(),
                user.getUsername(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getProfileImageUrl(),
                user.getRole(),
                user.getAccountType(),
                posts,
                feedbackTicketService.listMine(userId),
                farmService.listMyFarms(userId),
                licenseService.listMine(userId),
                paymentTransactionService.listMyTransactions(userId),
                warnings);
    }

    @Override
    public AdminUserSummaryResponse banUser(Long adminId, Long userId, String reason) {
        requireNotSelf(adminId, userId, "ban");
        User target = getUser(userId);
        requireNonAdminTarget(target, "banned");

        // Warning-first moderation: an account can only be banned after it has
        // already received at least one warning. The admin UI disables the Ban
        // button until then, but this is the enforcement point -- it holds even
        // if that's bypassed (e.g. a direct API call).
        if (!userWarningRepository.existsByRecipientId(userId)) {
            throw new BanRequiresWarningException(
                    "User " + userId + " must receive at least one warning before being banned.");
        }

        target.setIsBanned(true);
        User saved = userRepository.save(target);

        return toSummaryResponse(saved);
    }

    @Override
    public AdminUserSummaryResponse dismissFlag(Long adminId, Long userId) {
        User target = getUser(userId);

        target.setIsFlaggedForReview(false);
        User saved = userRepository.save(target);

        return toSummaryResponse(saved);
    }

    @Override
    public UserWarningResponse issueWarning(Long adminId, Long userId, IssueWarningRequest request) {
        if (!StringUtils.hasText(request.reason())) {
            throw new IllegalArgumentException("reason is required.");
        }
        requireNotSelf(adminId, userId, "warn");

        User admin = getUser(adminId);
        User target = getUser(userId);
        requireNonAdminTarget(target, "warned");

        UserWarning warning = new UserWarning();
        warning.setAdmin(admin);
        warning.setRecipient(target);
        warning.setReason(request.reason().trim());
        UserWarning saved = userWarningRepository.save(warning);

        notificationService.notifyAdminWarningIssued(saved);

        return toWarningResponse(saved);
    }

    @Override
    public void deleteUser(Long adminId, Long userId, String reason) {
        requireNotSelf(adminId, userId, "delete");
        User target = getUser(userId);
        requireNonAdminTarget(target, "deleted");

        // Every FK to User that ISN'T cascaded from the User side must be
        // cleared manually before the row itself can be deleted. Batches
        // (and everything that cascades from Batch -- daily logs,
        // expenses, inventory, payment transactions) ARE cascaded via
        // User.batches, so they're left to the final delete() below.
        groupChatMessageRepository.deleteBySenderId(userId);
        groupChatMemberRepository.deleteByIdUserId(userId);
        List<GroupChat> ownedGroupChats = groupChatRepository.findByCreatedById(userId);
        // deleteAll (not a bulk deleteBy query) so GroupChat's own
        // cascade=ALL/orphanRemoval on members+messages fires for every
        // other member's data in a group this user created.
        groupChatRepository.deleteAll(ownedGroupChats);

        chatMessageRepository.deleteBySenderIdOrReceiverId(userId, userId);
        feedbackTicketRepository.deleteBySubmittedById(userId);
        // Marketplace orders FK both users (buyer + seller) and the sell post,
        // so they must go before the user's own posts are deleted below. The
        // OR covers both directions: orders this user placed on other people's
        // posts, and other buyers' orders on this user's posts.
        marketplaceOrderRepository.deleteByBuyerIdOrSellerId(userId, userId);
        salesPostRepository.deleteByCreatorId(userId);
        // Buy-request offers reference users (as farmer) and buy_requests, and a
        // buy_request can point back at a winning offer -- clear/delete those
        // before removing the user's own requests and the user row itself.
        buyRequestRepository.clearFulfilledOfferReferencesForUser(userId);
        buyRequestOfferRepository.deleteByFarmerId(userId);
        buyRequestOfferRepository.deleteByBuyRequestCreatorId(userId);
        buyRequestRepository.deleteByCreatorId(userId);
        userPaymentMethodRepository.deleteByUserId(userId);
        appealRepository.deleteByWarning_RecipientId(userId);
        userWarningRepository.deleteByRecipientId(userId);
        notificationRepository.deleteByRecipientId(userId);

        userRepository.delete(target);
    }

    private Specification<User> buildSpecification(AdminUserFilter filter) {
        // Administrators are never listed as manageable users. This page exists
        // to moderate Farmers and Buyers -- every row action on it (ban, unban,
        // flag review) already refuses an ADMIN target via
        // requireNonAdminTarget(), so an admin row could only ever render a set
        // of buttons that error when clicked, and the signed-in admin saw their
        // own account sitting in the list they were moderating.
        //
        // Applied as the BASE of the specification rather than inside the
        // filter.role() branch below, so it holds no matter what the caller
        // asks for -- including ?role=ADMIN, which would otherwise be a way to
        // list exactly the accounts this is meant to hide.
        Specification<User> spec = (root, query, cb) ->
                cb.notEqual(root.get("role"), UserRole.ADMIN);
        if (filter.role() != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("role"), filter.role()));
        }
        if (filter.accountType() != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("accountType"), filter.accountType()));
        }
        if (filter.isFlaggedForReview() != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("isFlaggedForReview"), filter.isFlaggedForReview()));
        }
        if (filter.isBanned() != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("isBanned"), filter.isBanned()));
        }
        if (StringUtils.hasText(filter.location())) {
            String pattern = "%" + filter.location().trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, query, cb) -> cb.like(cb.lower(root.get("location")), pattern));
        }
        return spec;
    }

    private void requireNotSelf(Long adminId, Long targetUserId, String action) {
        if (adminId.equals(targetUserId)) {
            throw new UnauthorizedActionException("You cannot " + action + " your own account.");
        }
    }

    private void requireNonAdminTarget(User target, String pastTenseAction) {
        if (target.getRole() == UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + target.getId() + " is an Admin and cannot be " + pastTenseAction + " through this endpoint.");
        }
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " was not found."));
    }

    // Used by the single-target actions below (ban/unban/dismiss-flag/issue
    // warning), each of which only needs one row's count -- listUsers() uses
    // the batched overload instead to avoid N+1 across a page of users.
    private AdminUserSummaryResponse toSummaryResponse(User user) {
        return toSummaryResponse(user, userWarningRepository.countByRecipientId(user.getId()));
    }

    private AdminUserSummaryResponse toSummaryResponse(User user, long warningCount) {
        return new AdminUserSummaryResponse(
                user.getId(),
                opaqueIdCodec.encode(user.getId()),
                user.getFullName(),
                user.getUsername(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getLocation(),
                user.getProfileImageUrl(), // NEW -- fixes broken user avatars on Admin > Users
                user.getRole(),
                user.getAccountType(),
                user.getIsBanned(),
                user.getIsFlaggedForReview(),
                user.getCreatedDate(),
                warningCount);
    }

    private UserWarningResponse toWarningResponse(UserWarning warning) {
        AppealResponse appeal = appealRepository.findByWarningId(warning.getId())
                .map(this::toAppealResponse)
                .orElse(null);
        return new UserWarningResponse(
                warning.getId(),
                warning.getAdmin().getId(),
                warning.getAdmin().getUsername(),
                warning.getRecipient().getId(),
                warning.getRecipient().getUsername(),
                warning.getReason(),
                warning.getCreatedAt(),
                appeal);
    }

    private AppealResponse toAppealResponse(Appeal appeal) {
        return new AppealResponse(
                appeal.getId(),
                appeal.getWarning().getId(),
                appeal.getMessage(),
                appeal.getStatus(),
                appeal.getAdminResponse(),
                appeal.getCreatedAt(),
                appeal.getResolvedAt(),
                appeal.getResolvedBy() != null ? appeal.getResolvedBy().getUsername() : null);
    }

    private AdminUserProfileResponse.AdminUserPostSummary toPostSummary(SalesPost post) {
        return new AdminUserProfileResponse.AdminUserPostSummary(
                post.getId(), "SALE", post.getTitle(), post.getPrice(), post.getCreatedDate(),
                post.getStatus() != null ? post.getStatus().name() : null,
                post.getRejectionReason(), post.getDescription(), post.getQuantity(),
                post.getLocation(), post.getPhotoUrl(), post.getContactPhone());
    }

    // A buy post's "price" is the buyer's target price (ခြံဖမ်းဈေး) -- the
    // nearest equivalent of a sell post's asking price, and null when the
    // buyer named none.
    private AdminUserProfileResponse.AdminUserPostSummary toPostSummary(BuyRequest request) {
        return new AdminUserProfileResponse.AdminUserPostSummary(
                request.getId(), "BUY", request.getTitle(), request.getTargetPrice(), request.getCreatedDate(),
                request.getStatus() != null ? request.getStatus().name() : null,
                request.getRejectionReason(), request.getDescription(), request.getQuantity(),
                request.getLocation(), request.getPhotoUrl(), request.getContactPhone());
    }

}
