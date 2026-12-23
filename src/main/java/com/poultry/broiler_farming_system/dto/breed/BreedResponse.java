package com.poultry.broiler_farming_system.dto.breed;

import com.poultry.broiler_farming_system.entity.enums.BreedStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BreedResponse(
        Long id,
        String name,
        String origin,

        // Both null when the breed has no family yet. The name rides along so
        // a card can label itself without the client joining against the
        // family list it holds separately.
        Long familyId,
        String familyName,
        BigDecimal avgMarketWeightKg,
        Integer growthPeriodDays,
        BigDecimal fcr,
        String description,
        String imageUrl,
        BreedStatus status,
        LocalDateTime createdDate
) {
}
