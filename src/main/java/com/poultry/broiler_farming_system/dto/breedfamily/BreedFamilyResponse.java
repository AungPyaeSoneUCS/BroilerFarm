package com.poultry.broiler_farming_system.dto.breedfamily;

import java.time.LocalDateTime;

/**
 * A breed family as the admin Breeds page needs it: enough to draw a filter tab
 * (name + count) and to decide whether Delete is safe to offer.
 */
public record BreedFamilyResponse(
        Long id,
        String name,
        Integer displayOrder,

        // How many breeds sit in this family. Drives the number on the tab,
        // and lets the manage dialog grey out Delete for a family in use
        // instead of offering a button that always fails.
        long breedCount,

        LocalDateTime createdDate
) {
}
