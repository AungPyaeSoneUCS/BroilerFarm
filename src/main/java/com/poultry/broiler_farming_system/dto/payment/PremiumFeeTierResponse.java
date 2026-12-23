package com.poultry.broiler_farming_system.dto.payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PremiumFeeTierResponse(
        Long id,
        Integer minChickenCount,
        Integer maxChickenCount,
        BigDecimal feeAmount,
        LocalDateTime updatedAt
) {
}
