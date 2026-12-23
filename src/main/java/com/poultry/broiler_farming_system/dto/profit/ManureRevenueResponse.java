package com.poultry.broiler_farming_system.dto.profit;

import java.math.BigDecimal;

// revenue is always present (0 when either input is missing); bagCount and
// pricePerBag stay null so the form can tell "not recorded" from "zero".
public record ManureRevenueResponse(
        Integer bagCount,
        BigDecimal pricePerBag,
        BigDecimal revenue,
        String note) {
}
