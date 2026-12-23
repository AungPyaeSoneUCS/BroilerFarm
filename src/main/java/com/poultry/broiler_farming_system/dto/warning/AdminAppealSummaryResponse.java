package com.poultry.broiler_farming_system.dto.warning;

import com.poultry.broiler_farming_system.entity.enums.AppealStatus;

import java.time.LocalDateTime;

public record AdminAppealSummaryResponse(
        Long id,
        Long warningId,
        String warningReason,
        Long userId,
        String username,
        String message,
        AppealStatus status,
        String adminResponse,
        LocalDateTime createdAt
) {
}
