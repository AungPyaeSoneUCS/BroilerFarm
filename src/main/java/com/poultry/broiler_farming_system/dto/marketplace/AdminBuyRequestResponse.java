package com.poultry.broiler_farming_system.dto.marketplace;

import com.poultry.broiler_farming_system.entity.enums.DemandStatus;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record AdminBuyRequestResponse(
        Long id,
        Long creatorId,
        String creatorUsername,
        // Same fix as AdminSalesPostResponse: Admin > Posts already read this
        // field for buy requests too, and got undefined every time.
        String creatorProfileImageUrl,
        Boolean creatorIsBanned,
        Boolean creatorIsFlaggedForReview,
        String title,
        String description,
        Integer quantity,
        // Birds still needed -- see BuyRequestResponse.remainingQuantity.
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
        Long reviewedByAdminId,
        LocalDateTime reviewedAt,
        LocalDateTime createdDate
) {
}
