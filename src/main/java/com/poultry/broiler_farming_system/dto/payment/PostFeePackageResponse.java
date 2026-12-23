package com.poultry.broiler_farming_system.dto.payment;

import java.math.BigDecimal;

public record PostFeePackageResponse(
        Long id,
        String packageName,
        Integer durationMonths,
        BigDecimal feeAmount,
        Boolean isActive,
        Integer displayOrder
) {
}
