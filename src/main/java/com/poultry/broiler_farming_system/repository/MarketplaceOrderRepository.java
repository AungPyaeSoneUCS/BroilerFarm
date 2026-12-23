// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/repository/MarketplaceOrderRepository.java
//
// CHANGE (P0):
//   Added openOfferOrderQuantity(orderId) -- the counterpart to
//   sumOpenOfferOrderQuantityByBatchId, for ONE order rather than a whole
//   batch. BatchAvailabilityService.sellableCountExcludingOrder subtracts it
//   back out of the committed total so a seller can actually accept an order
//   that takes most or all of the flock.
// ============================================================================
package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.MarketplaceOrder;
import com.poultry.broiler_farming_system.entity.enums.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MarketplaceOrderRepository extends JpaRepository<MarketplaceOrder, Long> {

    /**
     * Pessimistic write lock on one order, for the two status transitions in
     * MarketplaceOrderServiceImpl (accept/reject) -- NOT for reads. A plain
     * unlocked {@code findById} is fine for {@code getForParticipant}, but
     * accept()/reject() first check {@code requirePending(order)} and then go
     * on to mutate stock; without a lock here, two concurrent calls on the
     * SAME order (a double-click, or a retried request) can both read PENDING
     * before either commits, and both proceed -- for a sell-post order,
     * literally double-deducting the post's quantity, since neither Batch nor
     * SalesPost being locked stops a second pass from re-reading the
     * now-updated post and subtracting from it again.
     *
     * <h2>Lock ordering</h2>
     *
     * <p>MarketplaceOrderServiceImpl already documents a strict
     * Batch -> SalesPost order for every route that can commit birds. This
     * order lock sits OUTSIDE that chain, always acquired FIRST, in the only
     * two methods that ever take it -- accept() and reject() lock the order,
     * then (accept() only) the batch, then the sales post, in that sequence,
     * every time. No other code path locks a specific MarketplaceOrder row at
     * all (placeOrder/placeOrderFromOffer only INSERT a new one), so this
     * cannot form a cycle with the existing chain.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM MarketplaceOrder o WHERE o.id = :id")
    Optional<MarketplaceOrder> findByIdForUpdate(@Param("id") Long id);

    // Seller's အော်ဒါများ tab -- every order across all their posts, newest
    // first.
    List<MarketplaceOrder> findBySellerIdOrderByOrderedAtDesc(Long sellerId);

    // Buyer's own order history.
    List<MarketplaceOrder> findByBuyerIdOrderByOrderedAtDesc(Long buyerId);

    // Sidebar bell.
    long countBySellerIdAndSeenBySellerFalse(Long sellerId);

    long countBySellerIdAndStatus(Long sellerId, OrderStatus status);

    // Bulk "mark the tab as read" -- one UPDATE instead of loading every
    // unseen row just to flip a boolean on it.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE MarketplaceOrder o SET o.seenBySeller = true " +
            "WHERE o.seller.id = :sellerId AND o.seenBySeller = false")
    int markAllSeenForSeller(@Param("sellerId") Long sellerId);

    // Buyer sidebar badge: answers the buyer hasn't looked at yet. PENDING
    // orders are excluded by the status filter at the call site -- an order
    // still awaiting the seller has no answer to be unread.
    long countByBuyerIdAndStatusInAndResponseSeenByBuyerFalse(Long buyerId, Collection<OrderStatus> statuses);

    long countByBuyerIdAndStatus(Long buyerId, OrderStatus status);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE MarketplaceOrder o SET o.responseSeenByBuyer = true " +
            "WHERE o.buyer.id = :buyerId AND o.responseSeenByBuyer = false")
    int markAllResponsesSeenForBuyer(@Param("buyerId") Long buyerId);

    // Birds already committed out of a batch by ACCEPTED orders. Used by
    // SalesPostServiceImpl to stop a seller re-posting stock they have
    // already sold; see the note there about why this is tracked here rather
    // than written back into the farmer's daily logs.
    // Explicit LEFT JOINs, not the implicit `o.salesPost.batch.id` path form:
    // an order has exactly one of salesPost/buyRequestOffer set, so the
    // implicit inner joins that path expression generates would silently drop
    // every order of the other kind -- and undercounting here lets a seller
    // re-list birds they have already committed.
    @Query("SELECT COALESCE(SUM(o.quantity), 0) FROM MarketplaceOrder o " +
            "LEFT JOIN o.salesPost sp LEFT JOIN sp.batch spBatch " +
            "LEFT JOIN o.buyRequestOffer bro LEFT JOIN bro.batch broBatch " +
            "WHERE o.status = com.poultry.broiler_farming_system.entity.enums.OrderStatus.ACCEPTED " +
            "AND (spBatch.id = :batchId OR broBatch.id = :batchId)")
    int sumAcceptedQuantityByBatchId(@Param("batchId") Long batchId);

    // Birds already CONFIRMED against a demand post -- the "real" committed
    // amount for partial fulfillment (see BuyRequest.demandStatus's javadoc
    // and MarketplaceOrderServiceImpl.accept()'s offer-fulfillment block).
    // Only offer-backed orders can ever match this join, so an implicit path
    // expression is fine here (unlike sumAcceptedQuantityByBatchId above,
    // which deliberately has to cover both order kinds).
    @Query("SELECT COALESCE(SUM(o.quantity), 0) FROM MarketplaceOrder o " +
            "WHERE o.buyRequestOffer.buyRequest.id = :buyRequestId " +
            "AND o.status = com.poultry.broiler_farming_system.entity.enums.OrderStatus.ACCEPTED")
    int sumAcceptedQuantityByBuyRequestId(@Param("buyRequestId") Long buyRequestId);

    // Birds held by a PENDING order that came from an accepted OFFER.
    //
    // This plugs a real hole in the reservation chain. createFromOffer() flips
    // the offer to ACCEPTED (so it leaves the open-offer sum) but saves the new
    // order as PENDING (so it is not in the accepted-order sum either). Between
    // the buyer's checkout and the seller's accept, those birds were therefore
    // counted by nothing at all, and the farmer could list the very same flock
    // again -- the exact over-sell this audit was asked to close.
    //
    // Restricted to offer-backed orders on purpose. A PENDING order against a
    // SELL POST is already reserved through that post's own undeducted
    // quantity, so counting it here as well would deduct the same birds twice
    // and hide stock the farmer really has.
    @Query("SELECT COALESCE(SUM(o.quantity), 0) FROM MarketplaceOrder o " +
            "JOIN o.buyRequestOffer bro JOIN bro.batch broBatch " +
            "WHERE o.status = com.poultry.broiler_farming_system.entity.enums.OrderStatus.PENDING " +
            "AND broBatch.id = :batchId")
    int sumOpenOfferOrderQuantityByBatchId(@Param("batchId") Long batchId);

    /**
     * The reservation ONE order contributes to the sum above -- 0 if it
     * contributes nothing.
     *
     * <h2>Why this exists</h2>
     *
     * <p>At accept time the order being accepted is still PENDING and
     * offer-backed, so it is inside
     * {@link #sumOpenOfferOrderQuantityByBatchId(Long)} and therefore inside
     * {@code BatchAvailabilityService.committedCount}. Comparing the order's
     * quantity against a total that already deducts that same quantity made
     * every large offer order unacceptable -- a 100-bird order on a 100-bird
     * batch computed "0 birds remain". This lets the accept-time check add the
     * order's own reservation back before comparing.
     *
     * <h2>Why the filters are exactly these</h2>
     *
     * <p>The PENDING and offer-backed conditions mirror the batch-level query
     * one for one, so this can only ever return a figure that really is in that
     * sum. Consequences, all deliberate:
     * <ul>
     *   <li>an order already flipped to ACCEPTED returns 0, so a retry or a
     *       double-submit adds nothing back and the check stays honest;</li>
     *   <li>a sell-post order returns 0, because such an order is reserved
     *       through its post's undeducted quantity rather than through this sum
     *       -- adding it back would invent birds that were never committed.</li>
     * </ul>
     *
     * <p>COALESCEd so a non-existent id returns 0 rather than null.
     */
    @Query("SELECT COALESCE(SUM(o.quantity), 0) FROM MarketplaceOrder o " +
            "JOIN o.buyRequestOffer bro " +
            "WHERE o.id = :orderId " +
            "AND o.status = com.poultry.broiler_farming_system.entity.enums.OrderStatus.PENDING")
    int openOfferOrderQuantity(@Param("orderId") Long orderId);

    // Money actually taken through the marketplace for one batch. Same
    // ACCEPTED-only, both-sources shape as sumAcceptedQuantityByBatchId above,
    // and COALESCEd so a batch with no online sales returns 0 rather than null.
    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM MarketplaceOrder o " +
            "LEFT JOIN o.salesPost sp LEFT JOIN sp.batch spBatch " +
            "LEFT JOIN o.buyRequestOffer bro LEFT JOIN bro.batch broBatch " +
            "WHERE o.status = com.poultry.broiler_farming_system.entity.enums.OrderStatus.ACCEPTED " +
            "AND (spBatch.id = :batchId OR broBatch.id = :batchId)")
    BigDecimal sumAcceptedRevenueByBatchId(@Param("batchId") Long batchId);

    // The individual ACCEPTED orders behind that figure, for the sales table
    // on the profit page.
    @Query("SELECT o FROM MarketplaceOrder o " +
            "LEFT JOIN o.salesPost sp LEFT JOIN sp.batch spBatch " +
            "LEFT JOIN o.buyRequestOffer bro LEFT JOIN bro.batch broBatch " +
            "WHERE o.status = com.poultry.broiler_farming_system.entity.enums.OrderStatus.ACCEPTED " +
            "AND (spBatch.id = :batchId OR broBatch.id = :batchId) " +
            "ORDER BY o.respondedAt DESC")
    List<MarketplaceOrder> findAcceptedByBatchId(@Param("batchId") Long batchId);

    void deleteByBuyRequestOfferId(Long offerId);

    // Admin-deleting a buy request wipes its offers, and orders FK those --
    // so the orders have to go first. Written out rather than derived because
    // the two-level nested path (order -> offer -> request) is exactly the
    // kind of name Spring Data's parser can resolve ambiguously.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM MarketplaceOrder o WHERE o.buyRequestOffer.id IN " +
            "(SELECT f.id FROM BuyRequestOffer f WHERE f.buyRequest.id = :buyRequestId)")
    int deleteByBuyRequestId(@Param("buyRequestId") Long buyRequestId);

    // Cascade helpers for the existing "delete a user / delete a post" paths,
    // which hard-delete their targets and would otherwise trip the FKs.
    void deleteBySalesPostId(Long salesPostId);

    void deleteByBuyerIdOrSellerId(Long buyerId, Long sellerId);
}
