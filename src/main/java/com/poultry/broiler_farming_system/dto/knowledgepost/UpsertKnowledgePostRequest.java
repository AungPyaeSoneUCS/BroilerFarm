package com.poultry.broiler_farming_system.dto.knowledgepost;

// Bound via @ModelAttribute from multipart/form-data fields (sent alongside
// the optional image/document parts), not a JSON @RequestBody -- a request
// can't mix a JSON body with file parts.
//
// status is gone: every article is published the moment it is saved, so a
// draft/published toggle was a field the admin had to set with no second state
// worth setting it to. postType is gone too, replaced by the admin-managed
// categoryId -- see ArticleCategory.
public record UpsertKnowledgePostRequest(
        String titleEn,
        String titleMy,
        String contentEn,
        String contentMy,

        // Optional: an article may be saved before any category exists, and
        // lands under the "no category" tab until one is picked.
        Long categoryId
) {
}
