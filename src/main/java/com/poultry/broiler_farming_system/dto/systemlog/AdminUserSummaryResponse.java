package com.poultry.broiler_farming_system.dto.systemlog;

import com.poultry.broiler_farming_system.entity.enums.AccountType;
import com.poultry.broiler_farming_system.entity.enums.UserRole;

import java.time.LocalDateTime;

public record AdminUserSummaryResponse(
        Long id,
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
        LocalDateTime createdDate
) {
}
