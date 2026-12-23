package com.poultry.broiler_farming_system.dto.breed;

import com.poultry.broiler_farming_system.entity.enums.BreedStatus;

import java.math.BigDecimal;

// Bound via @ModelAttribute from multipart/form-data fields (sent alongside
// the image file), not a JSON @RequestBody -- a request can't mix a JSON body
// with a file part.
public record UpsertBreedRequest(
        String name,
        String origin,

        // Optional -- an empty multipart field binds to null, which is the
        // "no family yet" case rather than an error. A non-null id that
        // matches no family IS an error (400), not a silent null.
        Long familyId,
        BigDecimal avgMarketWeightKg,
        Integer growthPeriodDays,
        BigDecimal fcr,
        String description,
        BreedStatus status
) {
}
