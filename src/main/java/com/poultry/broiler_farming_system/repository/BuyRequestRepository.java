package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.dto.analytics.LocationCountRow;
import com.poultry.broiler_farming_system.entity.BuyRequest;
import com.poultry.broiler_farming_system.entity.enums.DemandStatus;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BuyRequestRepository extends JpaRepository<BuyRequest, Long> {

    // Admin moderation view -- every status, newest first.
    List<BuyRequest> findAllByOrderByCreatedDateDesc();

    /**
     * Pessimistic write lock on one buy request, taken by
     * BuyRequestOfferServiceImpl.acceptOffer() before it sums confirmed +
     * reserved quantity against the target -- without it, two farmers'
     * concurrent acceptOffer() calls on the SAME request could both read the
     * same "remaining capacity" before either writes, and both proceed,
     * overcommitting the request past its target. Mirrors
     * BuyRequestOfferRepository.findByIdForUpdate exactly.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM BuyRequest b WHERE b.id = :id")
    Optional<BuyRequest> findByIdForUpdate(@Param("id") Long id);

    // NEW: public marketplace feed -- only ever APPROVED requests.
    List<BuyRequest> findByStatusOrderByCreatedDateDesc(PostStatus status);

    // NEW: public "active demand" feed -- APPROVED and still OPEN (not yet
    // FULFILLED). A fulfilled demand drops out of the marketplace.
    List<BuyRequest> findByStatusAndDemandStatusOrderByCreatedDateDesc(PostStatus status, DemandStatus demandStatus);

    // NEW: admin queue, pending only.
    List<BuyRequest> findByStatusOrderByCreatedDateAsc(PostStatus status);

    // Admin dashboard preview -- newest first, with the Pageable used purely
    // as a LIMIT so the dashboard's poll never pulls the whole queue.
    List<BuyRequest> findByStatusOrderByCreatedDateDesc(PostStatus status, Pageable pageable);

    long countByStatus(PostStatus status);

    long countByCreatorId(Long creatorId);

    // Admin User Profile -- this user's buy posts, merged with their sales
    // posts into one "posts by this user" list.
    List<BuyRequest> findByCreatorIdOrderByCreatedDateDesc(Long creatorId);

    void deleteByCreatorId(Long creatorId);

    // User-deletion cleanup: clear the winning-offer back-reference on any
    // request owned by this user, or fulfilled by an offer this user made, so
    // those offers can be deleted without violating the fulfilled_with_offer FK.
    // Uses FK-column comparisons (no association joins) to stay bulk-update-safe.
    @Modifying
    @Query("UPDATE BuyRequest b SET b.fulfilledWithOffer = null " +
            "WHERE b.creator.id = :userId " +
            "OR b.fulfilledWithOffer.id IN (SELECT o.id FROM BuyRequestOffer o WHERE o.farmer.id = :userId)")
    void clearFulfilledOfferReferencesForUser(@Param("userId") Long userId);

    // Grouped by the creator's normalized location -- see
    // UserRepository.countUsersByLocationAccountTypeAndRole for the rule.
    @Query("SELECT new com.poultry.broiler_farming_system.dto.analytics.LocationCountRow(" +
            "COALESCE(NULLIF(UPPER(TRIM(b.creator.location)), ''), 'UNSPECIFIED'), COUNT(b)) " +
            "FROM BuyRequest b " +
            "GROUP BY COALESCE(NULLIF(UPPER(TRIM(b.creator.location)), ''), 'UNSPECIFIED')")
    List<LocationCountRow> countByLocation();
}
