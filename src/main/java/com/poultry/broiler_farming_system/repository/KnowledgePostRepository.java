package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.KnowledgePost;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KnowledgePostRepository extends JpaRepository<KnowledgePost, Long> {

    // Newest first, so the article grid opens on the latest writing without
    // the client having to sort what it was given.
    List<KnowledgePost> findAllByOrderByCreatedDateDescIdDesc();

    // Drives the count on each category filter tab, and the "still in use"
    // guard on category deletion.
    long countByCategoryId(Long categoryId);
}
