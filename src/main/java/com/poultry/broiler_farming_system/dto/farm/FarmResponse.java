package com.poultry.broiler_farming_system.dto.farm;

import com.poultry.broiler_farming_system.dto.batch.BatchResponse;

import java.time.LocalDateTime;
import java.util.List;

/**
 * A farm plus all of its batch runs (most recent first). The frontend renders
 * one card per farm, driven off the latest batch in {@code batches}.
 */
public record FarmResponse(
        Long id,
        Long farmerId,
        String farmName,
        Integer initialChickenCount,
        LocalDateTime createdDate,
        List<BatchResponse> batches
) {
}
