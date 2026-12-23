package com.poultry.broiler_farming_system.dto.marketplace;

import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminSalesPostResponse(
        Long id,
        Long creatorId,
        String creatorUsername,
        // Admin > Posts renders the author's avatar from this field
        // (admin/assets/js/posts-page.js maps it to `avatar`). It was missing
        // from this record while the frontend already read it, so every row on
        // that page fell back to initials no matter what the user had uploaded.
        // The public-feed SalesPostResponse has carried it all along, which is
        // why the same post showed a photo in the marketplace and none here.
        String creatorProfileImageUrl,
        Boolean creatorIsBanned,
        Boolean creatorIsFlaggedForReview,
        String title,
        String description,
        BigDecimal price,
        // NEW: what `price` is quoted per -- the post detail modal was
        // hardcoding "တစ်ပိဿာ" (per viss) for every sale post regardless of
        // what the seller actually chose, which misreported price on any
        // post priced per bird instead.
        PriceUnit priceUnit,
        Integer quantity,
        // NEW: average bird weight + its unit -- entered by the seller
        // (SalesPost.averageWeight/weightUnit) but never made it into this
        // admin-facing DTO, so it was invisible to a reviewing admin no
        // matter what the frontend did.
        BigDecimal averageWeight,
        WeightUnit weightUnit,
        String location,
        // NEW: the seller's exact farm address -- distinct from `location`
        // (just the region/state) -- same "collected but never exposed"
        // gap as averageWeight above.
        String farmAddress,
        String photoUrl,
        String contactPhone,
        PostStatus status,
        String rejectionReason,
        Long reviewedByAdminId,
        LocalDateTime reviewedAt,
        LocalDateTime createdDate
) {
}
