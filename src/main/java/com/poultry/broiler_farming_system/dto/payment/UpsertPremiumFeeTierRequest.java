package com.poultry.broiler_farming_system.dto.payment;

import java.math.BigDecimal;

// Used for both create (POST) and edit (PUT) of a single tier row.
public record UpsertPremiumFeeTierRequest(
        Integer minChickenCount,
        Integer maxChickenCount,
        BigDecimal feeAmount
) {
}
