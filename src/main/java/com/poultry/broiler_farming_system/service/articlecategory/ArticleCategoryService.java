package com.poultry.broiler_farming_system.service.articlecategory;

import com.poultry.broiler_farming_system.dto.articlecategory.ArticleCategoryResponse;
import com.poultry.broiler_farming_system.dto.articlecategory.UpsertArticleCategoryRequest;

import java.util.List;

public interface ArticleCategoryService {

    /** Tab-strip order (displayOrder, then name), each with its article count. */
    List<ArticleCategoryResponse> listCategories();

    ArticleCategoryResponse createCategory(UpsertArticleCategoryRequest request);

    ArticleCategoryResponse updateCategory(Long categoryId, UpsertArticleCategoryRequest request);

    /**
     * Refuses while any article still points at the category -- see the impl
     * for why this is not a silent unlink.
     */
    void deleteCategory(Long categoryId);
}
