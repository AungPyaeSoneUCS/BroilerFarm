package com.poultry.broiler_farming_system.dto.warning;

import java.time.LocalDateTime;

public record WarningWithAppealResponse(
        Long id,
        String adminUsername,
        String reason,
        LocalDateTime createdAt,
        AppealResponse appeal
) {
}
