package com.poultry.broiler_farming_system.dto.warning;

import com.poultry.broiler_farming_system.entity.enums.AppealStatus;

import java.time.LocalDateTime;

public record AppealResponse(
        Long id,
        Long warningId,
        String message,
        AppealStatus status,
        String adminResponse,
        LocalDateTime createdAt,
        LocalDateTime resolvedAt,
        String resolvedByUsername
) {
}
