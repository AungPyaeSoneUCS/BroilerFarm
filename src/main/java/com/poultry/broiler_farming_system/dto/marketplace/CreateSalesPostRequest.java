package com.poultry.broiler_farming_system.dto.marketplace;

import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;

// Bound via @ModelAttribute from multipart/form-data fields (sent alongside
// the photo file), not a JSON @RequestBody -- a request can't mix a JSON
// body with a file part.
//
// Location / contactPhone are auto-filled read-only from the seller's profile
// on the client, but still sent (and re-validated) here. The seller must pick
// a batch (batchId) and the quantity cannot exceed that batch's available
// bird count -- see SalesPostServiceImpl.createPost. price is the unit price,
// interpreted per priceUnit (PER_VISS / PER_BIRD).
public record CreateSalesPostRequest(
        String title,
        String description,
        BigDecimal price,
        PriceUnit priceUnit,
        Integer quantity,
        Long batchId,
        String farmAddress,
        BigDecimal averageWeight,
        WeightUnit weightUnit,
        String location,
        String contactPhone
) {
}
