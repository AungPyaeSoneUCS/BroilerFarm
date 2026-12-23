package com.poultry.broiler_farming_system.dto.profit;

import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// One ACCEPTED marketplace order against this batch, sized for the
// "အွန်လိုင်း ရောင်းချမှုများ" table on the batch-cost page -- the same
// columns as OfflineSaleResponse's table right above it (minus a note field,
// which an online order has no equivalent of). saleDate is respondedAt: the
// moment the seller accepted is when the sale became real, matching exactly
// what sumAcceptedRevenueByBatchId/sumAcceptedQuantityByBatchId already count.
public record OnlineSaleResponse(
        Long orderId,
        String buyerName,
        Integer quantity,
        BigDecimal averageWeight,
        WeightUnit weightUnit,
        BigDecimal unitPrice,
        PriceUnit priceUnit,
        BigDecimal totalAmount,
        LocalDateTime saleDate) {
}
