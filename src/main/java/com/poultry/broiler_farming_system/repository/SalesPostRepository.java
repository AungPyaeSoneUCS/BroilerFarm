package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.dto.analytics.LocationCountRow;
import com.poultry.broiler_farming_system.entity.SalesPost;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SalesPostRepository extends JpaRepository<SalesPost, Long> {

    // NEW: row-locked read used by the order flow. Placing and accepting an
    // order both read the post's remaining quantity, decide against it and
    // write it back; without SELECT ... FOR UPDATE two concurrent accepts on
    // the same post would each see the pre-deduction stock and oversell it.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM SalesPost s WHERE s.id = :id")
    Optional<SalesPost> findByIdForUpdate(@Param("id") Long id);

    // Admin moderation view -- every status, newest first.
    List<SalesPost> findAllByOrderByCreatedDateDesc();

    // NEW: public marketplace feed -- only ever APPROVED posts.
    List<SalesPost> findByStatusOrderByCreatedDateDesc(PostStatus status);

    // NEW: admin queue, pending only.
    List<SalesPost> findByStatusOrderByCreatedDateAsc(PostStatus status);

    // Admin dashboard preview -- newest first, with the Pageable used purely
    // as a LIMIT so the dashboard's poll never pulls the whole queue.
    List<SalesPost> findByStatusOrderByCreatedDateDesc(PostStatus status, Pageable pageable);

    long countByStatus(PostStatus status);

    long countByCreatorId(Long creatorId);

    void deleteByCreatorId(Long creatorId);

    // Backs the "Posts" section of the admin User Profile view (Poultry
    // Farmers only -- see AdminUserServiceImpl.getUserProfile). Any status,
    // so a creator can see their own pending/rejected posts too.
    List<SalesPost> findByCreatorIdOrderByCreatedDateDesc(Long creatorId);

    // Birds a batch has RESERVED in still-live sell posts. A listed bird is
    // spoken for even though no money has moved: leaving it out is what let a
    // farmer with 100 birds create two 100-bird posts, since neither one
    // deducted from what the other could see.
    //
    // PENDING + APPROVED both count. A PENDING post is awaiting admin review
    // and can still go live, so its birds must stay reserved; only REJECTED
    // releases them. quantity > 0 skips sold-out posts, and IS NOT NULL skips
    // legacy posts created before batch/stock linkage (their quantity is
    // unknown, not zero -- counting NULL as 0 is what SUM does anyway).
    //
    // No double-count with sumAcceptedQuantityByBatchId: accepting an order
    // moves birds OUT of post.quantity and INTO the accepted-order sum in the
    // same transaction, so the pair always totals the same reservation.
    @Query("SELECT COALESCE(SUM(s.quantity), 0) FROM SalesPost s " +
            "WHERE s.batch.id = :batchId AND s.quantity IS NOT NULL AND s.quantity > 0 " +
            "AND s.status IN (com.poultry.broiler_farming_system.entity.enums.PostStatus.PENDING, " +
            "com.poultry.broiler_farming_system.entity.enums.PostStatus.APPROVED)")
    int sumLiveQuantityByBatchId(@Param("batchId") Long batchId);

    // The same live posts as rows, for the sold-out sweep that zeroes them.
    @Query("SELECT s FROM SalesPost s " +
            "WHERE s.batch.id = :batchId AND s.quantity IS NOT NULL AND s.quantity > 0 " +
            "AND s.status IN (com.poultry.broiler_farming_system.entity.enums.PostStatus.PENDING, " +
            "com.poultry.broiler_farming_system.entity.enums.PostStatus.APPROVED)")
    List<SalesPost> findLiveByBatchId(@Param("batchId") Long batchId);

    // Grouped by the creator's normalized location -- see
    // UserRepository.countUsersByLocationAccountTypeAndRole for the rule.
    // Deliberately counts every status (not just APPROVED) since this feeds
    // location-density analytics, not the public feed.
    @Query("SELECT new com.poultry.broiler_farming_system.dto.analytics.LocationCountRow(" +
            "COALESCE(NULLIF(UPPER(TRIM(s.creator.location)), ''), 'UNSPECIFIED'), COUNT(s)) " +
            "FROM SalesPost s " +
            "GROUP BY COALESCE(NULLIF(UPPER(TRIM(s.creator.location)), ''), 'UNSPECIFIED')")
    List<LocationCountRow> countByLocation();
}
