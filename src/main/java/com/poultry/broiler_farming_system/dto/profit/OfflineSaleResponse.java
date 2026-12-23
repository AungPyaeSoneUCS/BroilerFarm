package com.poultry.broiler_farming_system.dto.profit;

import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;
import java.time.LocalDate;

public record OfflineSaleResponse(
        Long id,
        Long batchId,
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
