package com.poultry.broiler_farming_system.dto.user;

import com.poultry.broiler_farming_system.entity.enums.AccountType;
import com.poultry.broiler_farming_system.entity.enums.UserRole;

import java.time.LocalDateTime;

public record AdminUserSummaryResponse(
        Long id,
        // NEW: OpaqueIdCodec token for this user -- users-page.js builds the
        // /admin/users/{token} row-click link from this instead of `id`, so
        // the Users list never puts a raw database id in a URL.
        String profileToken,
        String fullName,
        String username,
        String email,
        String phoneNumber,
        String location,
        // NEW: the Users list row was always rendering an initials avatar
        // because this field never existed on the DTO -- see
        // AdminUserServiceImpl.toSummaryResponse() and users-page.js's render().
        String profileImageUrl,
        UserRole role,
        AccountType accountType,
        Boolean isBanned,
        Boolean isFlaggedForReview,
        LocalDateTime createdDate,
        // NEW: total warnings ever issued to this user -- drives the admin
        // Users page's "Warned" tab and the ban-requires-warning gate in the UI.
        long warningCount
) {
}