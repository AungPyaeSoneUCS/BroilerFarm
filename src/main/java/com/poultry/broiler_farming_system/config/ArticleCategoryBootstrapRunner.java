package com.poultry.broiler_farming_system.config;

import com.poultry.broiler_farming_system.entity.ArticleCategory;
import com.poultry.broiler_farming_system.repository.ArticleCategoryRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Seeds the two article categories the system starts with.
 *
 * <p>ddl-auto=update creates the {@code article_categories} table but cannot
 * put anything in it, and an empty table means the Articles page opens with no
 * filter tabs and no category to file a new article under. Runs once at
 * startup and no-ops as soon as any category exists -- so an admin who renames
 * or deletes these two never has them reappear underneath them.
 *
 * <p>Deliberately does NOT backfill existing articles: mapping the old
 * post_type enum onto these is a content decision, and a wrong category is a
 * wrong fact in front of a farmer. Those articles surface under the page's
 * "အမျိုးအစား မသတ်မှတ်ရသေး" tab to be classified from the UI. See
 * db/migration/article_category.sql for a SQL backfill if you want one.
 */
@Component
@RequiredArgsConstructor
@Order(20)
public class ArticleCategoryBootstrapRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(ArticleCategoryBootstrapRunner.class);

    private static final List<String> DEFAULT_CATEGORIES = List.of(
            "ကြက်ရောဂါလမ်းညွှန်",
            "အကြံပြုချက်"
    );

    private final ArticleCategoryRepository articleCategoryRepository;

    @Override
    public void run(String... args) {
        if (articleCategoryRepository.count() > 0) {
            return;
        }

        for (int i = 0; i < DEFAULT_CATEGORIES.size(); i++) {
            ArticleCategory category = new ArticleCategory();
            category.setName(DEFAULT_CATEGORIES.get(i));
            category.setDisplayOrder(i + 1);
            articleCategoryRepository.save(category);
        }

        log.info("Seeded {} default article categories.", DEFAULT_CATEGORIES.size());
    }
}
