package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.BuyRequestOffer;
import com.poultry.broiler_farming_system.entity.enums.OfferStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BuyRequestOfferRepository extends JpaRepository<BuyRequestOffer, Long> {

    // Offers on a single demand post, newest first -- the buyer's review list.
    List<BuyRequestOffer> findByBuyRequestIdOrderByCreatedDateDesc(Long buyRequestId);

    /**
     * Pessimistic write lock on one offer, for the three status transitions in
     * BuyRequestOfferServiceImpl (accept/decline/withdraw).
     *
     * <p>Without this, two concurrent calls against the same offer -- a
     * double-click on Accept, or a retried request after a flaky connection --
     * could both read PENDING before either writes, and both proceed: two
     * MarketplaceOrders created off one offer, or an accept racing a withdraw
     * with no winner enforced. Mirrors BatchRepository.findByIdForUpdate /
     * SalesPostRepository.findByIdForUpdate exactly, including the lock-
     * ordering rule those document: acceptOffer() is reached from
     * MarketplaceOrderServiceImpl.placeOrderFromOffer() AFTER that method's own
     * Batch lock, so this never introduces a new lock ordering relative to the
     * Batch -> SalesPost/Offer convention those classes already establish.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM BuyRequestOffer o WHERE o.id = :id")
    Optional<BuyRequestOffer> findByIdForUpdate(@Param("id") Long id);

    // A farmer's own submitted offers, newest first -- "My Offers".
    List<BuyRequestOffer> findByFarmerIdOrderByCreatedDateDesc(Long farmerId);

    // Every still-PENDING offer on a request -- used when the buyer accepts one
    // offer so the rest can be auto-DECLINED.
    List<BuyRequestOffer> findByBuyRequestIdAndStatus(Long buyRequestId, OfferStatus status);

    // Every offer still capable of turning into a deal -- PENDING (an open
    // quote) or ACCEPTED (reserved, awaiting the farmer's order confirmation).
    // Used by BuyRequestOfferServiceImpl.autoDeclineOtherOffers to bulk-DECLINE
    // the field whenever a demand post becomes FULFILLED, whichever route got
    // it there.
    List<BuyRequestOffer> findByBuyRequestIdAndStatusIn(Long buyRequestId, Collection<OfferStatus> statuses);

    // Guard against a farmer stacking multiple live offers on the same demand.
    boolean existsByBuyRequestIdAndFarmerIdAndStatus(Long buyRequestId, Long farmerId, OfferStatus status);

    // Birds reserved but not yet confirmed: every ACCEPTED offer on a request
    // always has exactly one still-PENDING order sitting with a farmer (see
    // MarketplaceOrderServiceImpl.placeOrderFromOffer). acceptOffer() adds
    // this to the confirmed-order sum to compute remaining capacity before
    // letting a NEW offer be reserved -- see BuyRequestOfferServiceImpl's
    // acceptOffer() javadoc.
    @Query("SELECT COALESCE(SUM(o.offeredQuantity), 0) FROM BuyRequestOffer o " +
            "WHERE o.buyRequest.id = :buyRequestId AND o.status = :status")
    int sumOfferedQuantityByBuyRequestIdAndStatus(@Param("buyRequestId") Long buyRequestId,
                                                   @Param("status") OfferStatus status);

    // Shown as an "interest" count on the demand card.
    long countByBuyRequestId(Long buyRequestId);

    // Open (PENDING) offers as rows, for the sold-out sweep that closes them.
    // A PENDING offer is only a quote, not a stock reservation -- see
    // BatchAvailabilityService's class javadoc for why it is deliberately
    // NOT summed into committedCount -- but once a batch is actually retired
    // (sold out, cycle-ended) its open quotes are genuinely undeliverable and
    // still need withdrawing.
    @Query("SELECT o FROM BuyRequestOffer o " +
            "WHERE o.batch.id = :batchId " +
            "AND o.status = com.poultry.broiler_farming_system.entity.enums.OfferStatus.PENDING")
    List<BuyRequestOffer> findOpenByBatchId(@Param("batchId") Long batchId);

    // Bulk cleanup when a buy request is deleted by an admin.
    void deleteByBuyRequestId(Long buyRequestId);

    // User-deletion cleanup: offers this user made on any post.
    @Modifying
    @Query("DELETE FROM BuyRequestOffer o WHERE o.farmer.id = :userId")
    void deleteByFarmerId(@Param("userId") Long userId);

    // User-deletion cleanup: every offer on posts this user created.
    @Modifying
    @Query("DELETE FROM BuyRequestOffer o WHERE o.buyRequest.creator.id = :userId")
    void deleteByBuyRequestCreatorId(@Param("userId") Long userId);
}
