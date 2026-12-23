package com.poultry.broiler_farming_system.dto.articlecategory;

import java.time.LocalDateTime;

/**
 * An article category as the Articles pages need it: enough to draw a filter
 * tab (name + count) and to decide whether Delete is safe to offer.
 */
public record ArticleCategoryResponse(
        Long id,
        String name,
        Integer displayOrder,

        // How many articles sit in this category. Drives the number on the tab,
        // and lets the manage dialog grey out Delete for a category in use
        // instead of offering a button that always fails.
        long articleCount,

        LocalDateTime createdDate
) {
}
