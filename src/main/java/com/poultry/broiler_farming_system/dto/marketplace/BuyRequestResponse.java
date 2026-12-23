package com.poultry.broiler_farming_system.dto.marketplace;

import com.poultry.broiler_farming_system.entity.enums.DemandStatus;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record BuyRequestResponse(
        Long id,
        Long creatorId,
        String creatorUsername,
        String creatorProfileImageUrl,
        String title,
        String description,
        Integer quantity,
        // Birds still needed: quantity minus every CONFIRMED order's quantity
        // so far (partial fulfillment -- see BuyRequest.demandStatus's
        // javadoc). Null only if quantity itself is null.
        Integer remainingQuantity,
        String sizeWeight,
        BigDecimal targetPrice,
        LocalDate requiredDate,
        String location,
        String photoUrl,
        String contactPhone,
        PostStatus status,
        DemandStatus demandStatus,
        LocalDateTime fulfilledAt,
        long offerCount,
        String rejectionReason,
        LocalDateTime createdDate
) {
}
