package com.poultry.broiler_farming_system.dto.marketplace;

import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// Used both for the public marketplace feed (always status=APPROVED there,
// since SalesPostServiceImpl.listPosts() only returns approved rows) and
// for a creator viewing their own post via listMine() (any status).
public record SalesPostResponse(
        Long id,
        Long creatorId,
        String creatorUsername,
        String creatorProfileImageUrl,
        String title,
        String description,
        BigDecimal price,
        PriceUnit priceUnit,
        Integer quantity,
        Long batchId,
        String batchName,
        // ကြက်ခြံအမည်, resolved live from the batch's farm. Distinct from
        // batchName above, which is a copy taken when the batch was created
        // and goes stale the moment the farm is renamed.
        String farmName,
        String farmAddress,
        BigDecimal averageWeight,
        WeightUnit weightUnit,
        String location,
        String photoUrl,
        String contactPhone,
        PostStatus status,
        String rejectionReason,
        LocalDateTime createdDate
) {
}
