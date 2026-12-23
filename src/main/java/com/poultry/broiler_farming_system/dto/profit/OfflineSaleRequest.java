package com.poultry.broiler_farming_system.dto.profit;

import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;
import java.time.LocalDate;

// ခြံမှ တိုက်ရိုက် ရောင်းချမှု တစ်ခု ထည့်သွင်းရန်။
//
// totalAmount is optional: leave it out and the service computes it with the
// same MarketplacePricing rule the online orders use. Supply it and yours
// wins -- a farm-gate deal is often rounded or discounted away from the
// arithmetic, and the recorded revenue must be the money that changed hands.
public record OfflineSaleRequest(
        String buyerName,
        String buyerPhone,
        Integer quantity,
        BigDecimal averageWeight,
        WeightUnit weightUnit,
        BigDecimal unitPrice,
        PriceUnit priceUnit,
        BigDecimal totalAmount,
        LocalDate saleDate,
        String note) {
}
