package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.articlecategory.ArticleCategoryResponse;
import com.poultry.broiler_farming_system.dto.articlecategory.UpsertArticleCategoryRequest;
import com.poultry.broiler_farming_system.service.articlecategory.ArticleCategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Knowledge-article categories (ကြက်ရောဂါလမ်းညွှန်, အကြံပြုချက်, ...).
 *
 * <p>Mirrors BreedFamilyController: GET is open to any authenticated user,
 * because the categories drive the filter tabs on the farmer and buyer article
 * guides as well as the admin page. The write endpoints are ADMIN-only via
 * SecurityConfig, the same way the article writes are.
 */
@RestController
@RequestMapping("/api/v1/article-categories")
@RequiredArgsConstructor
public class ArticleCategoryController {

    private final ArticleCategoryService articleCategoryService;

    @GetMapping
    public List<ArticleCategoryResponse> listCategories() {
        return articleCategoryService.listCategories();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ArticleCategoryResponse createCategory(@Valid @RequestBody UpsertArticleCategoryRequest request) {
        return articleCategoryService.createCategory(request);
    }

    @PutMapping("/{categoryId}")
    public ArticleCategoryResponse updateCategory(
            @PathVariable Long categoryId,
            @Valid @RequestBody UpsertArticleCategoryRequest request) {
        return articleCategoryService.updateCategory(categoryId, request);
    }

    @DeleteMapping("/{categoryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long categoryId) {
        articleCategoryService.deleteCategory(categoryId);
    }
}
