package com.poultry.broiler_farming_system.service.adminuser;

import com.poultry.broiler_farming_system.dto.user.AdminUserDetailResponse;
import com.poultry.broiler_farming_system.dto.user.AdminUserFilter;
import com.poultry.broiler_farming_system.dto.user.AdminUserProfileResponse;
import com.poultry.broiler_farming_system.dto.user.AdminUserSummaryResponse;
import com.poultry.broiler_farming_system.dto.user.IssueWarningRequest;
import com.poultry.broiler_farming_system.dto.user.UserWarningResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AdminUserService {

    // Any combination of filter fields may be null/absent.
    Page<AdminUserSummaryResponse> listUsers(AdminUserFilter filter, Pageable pageable);

    // Includes batch/post counts and a payment-status-count summary --
    // PaymentTransaction has no monetary amount field to sum.
    AdminUserDetailResponse getUserDetail(Long userId);

    // NEW: backs the full-page admin User Profile view. Heavier than
    // getUserDetail() above -- returns actual lists (posts/batches/
    // payments/update requests), not just counts. posts/batches are only
    // ever non-empty for a "Paid Farmer" (accountType == FARMER &&
    // role == PAID); every other user gets empty lists there rather than
    // an error.
    AdminUserProfileResponse getUserProfile(Long userId);

    // Idempotent: banning an already-banned user just re-saves the same
    // state. Refuses to act on the caller's own account or an ADMIN target.
    // Permanent by design -- there is no unbanUser(): once isBanned flips to
    // true here, nothing in this service ever flips it back.
    AdminUserSummaryResponse banUser(Long adminId, Long userId, String reason);

    // Clears isFlaggedForReview after an admin has reviewed the automated
    // profanity flag. Idempotent; no ADMIN/self guard since this isn't punitive.
    AdminUserSummaryResponse dismissFlag(Long adminId, Long userId);

    // Records a formal warning (new user_warnings row) without banning.
    // Refuses to act on the caller's own account or an ADMIN target.
    UserWarningResponse issueWarning(Long adminId, Long userId, IssueWarningRequest request);

    // Full cascade hard-delete: cleans up every FK to this user that isn't
    // already JPA-cascaded (sales posts, buy requests, chat messages, group
    // chat messages/memberships, group chats they created, feedback
    // tickets, warnings they received, notifications received) before
    // deleting the row itself. Batches (and everything that cascades from a
    // batch -- daily logs, alarms, expenses, inventory, payment
    // transactions) are cascaded automatically via User.batches. Refuses to
    // act on the caller's own account or an ADMIN target.
    void deleteUser(Long adminId, Long userId, String reason);
}
