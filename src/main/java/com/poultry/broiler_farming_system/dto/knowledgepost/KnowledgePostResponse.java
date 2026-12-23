package com.poultry.broiler_farming_system.dto.knowledgepost;

/**
 * One knowledge article, as every article page (admin, farmer, buyer) reads it.
 *
 * <p>Author, created date and status are deliberately absent: the article cards
 * show none of them, and a field no screen renders is a field that drifts.
 * The columns still exist on the entity ({@code admin} is NOT NULL, and
 * {@code created_date} is a {@code @CreationTimestamp}) -- they are simply not
 * part of the contract any more.
 */
public record KnowledgePostResponse(
        Long id,

        // Both null when the article has no category yet. The name rides along
        // so a card can label itself without the client joining against the
        // category list it holds separately -- same shape as BreedResponse.
        Long categoryId,
        String categoryName,

        String titleEn,
        String titleMy,
        String contentEn,
        String contentMy,
        String imageUrl,
        String documentUrl
) {
}
