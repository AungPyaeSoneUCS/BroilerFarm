package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.ArticleCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ArticleCategoryRepository extends JpaRepository<ArticleCategory, Long> {

    // Tab-strip order: the admin's chosen position, then name so equal
    // positions (the default 0) still come out in a stable order.
    List<ArticleCategory> findAllByOrderByDisplayOrderAscNameAsc();

    Optional<ArticleCategory> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
