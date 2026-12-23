package com.poultry.broiler_farming_system.service.articlecategory;

import com.poultry.broiler_farming_system.dto.articlecategory.ArticleCategoryResponse;
import com.poultry.broiler_farming_system.dto.articlecategory.UpsertArticleCategoryRequest;
import com.poultry.broiler_farming_system.entity.ArticleCategory;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.ArticleCategoryRepository;
import com.poultry.broiler_farming_system.repository.KnowledgePostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional
public class ArticleCategoryServiceImpl implements ArticleCategoryService {

    private final ArticleCategoryRepository articleCategoryRepository;
    private final KnowledgePostRepository knowledgePostRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ArticleCategoryResponse> listCategories() {
        return articleCategoryRepository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public ArticleCategoryResponse createCategory(UpsertArticleCategoryRequest request) {
        String name = requireName(request);

        if (articleCategoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("'" + name + "' အမျိုးအစား ရှိပြီးသား ဖြစ်ပါသည်။");
        }

        ArticleCategory category = new ArticleCategory();
        category.setName(name);
        category.setDisplayOrder(resolveDisplayOrder(request));

        return toResponse(articleCategoryRepository.save(category));
    }

    @Override
    public ArticleCategoryResponse updateCategory(Long categoryId, UpsertArticleCategoryRequest request) {
        String name = requireName(request);
        ArticleCategory category = findCategory(categoryId);

        // ...AndIdNot so saving a category without renaming it isn't reported
        // as a clash with itself.
        if (articleCategoryRepository.existsByNameIgnoreCaseAndIdNot(name, categoryId)) {
            throw new DuplicateResourceException("'" + name + "' အမျိုးအစား ရှိပြီးသား ဖြစ်ပါသည်။");
        }

        category.setName(name);
        if (request.displayOrder() != null) {
            category.setDisplayOrder(request.displayOrder());
        }

        return toResponse(articleCategoryRepository.save(category));
    }

    @Override
    public void deleteCategory(Long categoryId) {
        ArticleCategory category = findCategory(categoryId);

        // Not a silent unlink, for the same reason BreedFamilyServiceImpl
        // refuses: nulling the category on every article that used it turns one
        // click into a scattered, invisible edit of content the farmer and buyer
        // guides also read, with no undo. Making the admin reassign the articles
        // first keeps the decision where the knowledge is.
        long inUse = knowledgePostRepository.countByCategoryId(categoryId);
        if (inUse > 0) {
            throw new IllegalArgumentException(
                    "'" + category.getName() + "' အမျိုးအစားတွင် ဆောင်းပါး " + inUse
                            + " ခု ရှိနေသေးသဖြင့် ဖျက်၍မရပါ။ ၎င်းတို့ကို အခြားအမျိုးအစားသို့ အရင်ပြောင်းပါ။");
        }

        articleCategoryRepository.delete(category);
    }

    private String requireName(UpsertArticleCategoryRequest request) {
        if (request == null || !StringUtils.hasText(request.name())) {
            throw new IllegalArgumentException("အမျိုးအစား အမည် ဖြည့်စွက်ပါ။");
        }
        return request.name().trim();
    }

    /**
     * A category added without an explicit position goes to the end of the tab
     * strip rather than to 0, where it would silently jump ahead of everything
     * the admin has already arranged.
     */
    private int resolveDisplayOrder(UpsertArticleCategoryRequest request) {
        if (request.displayOrder() != null) {
            return request.displayOrder();
        }
        return articleCategoryRepository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(ArticleCategory::getDisplayOrder)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .map(max -> max + 1)
                .orElse(0);
    }

    private ArticleCategory findCategory(Long categoryId) {
        return articleCategoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Article category " + categoryId + " was not found."));
    }

    private ArticleCategoryResponse toResponse(ArticleCategory category) {
        return new ArticleCategoryResponse(
                category.getId(),
                category.getName(),
                category.getDisplayOrder(),
                knowledgePostRepository.countByCategoryId(category.getId()),
                category.getCreatedDate()
        );
    }
}
