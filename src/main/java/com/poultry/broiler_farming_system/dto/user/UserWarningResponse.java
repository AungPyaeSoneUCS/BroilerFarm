package com.poultry.broiler_farming_system.dto.user;

import com.poultry.broiler_farming_system.dto.warning.AppealResponse;

import java.time.LocalDateTime;

public record UserWarningResponse(
        Long id,
        Long adminId,
        String adminUsername,
        Long recipientId,
        String recipientUsername,
        String reason,
        LocalDateTime createdAt,
        // NEW: the recipient's appeal against this warning, if any -- lets the
        // admin review modal show appeal status without a second fetch.
        AppealResponse appeal
) {
}
