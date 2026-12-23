// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/repository/BatchRepository.java
//
// CHANGES (P1 -- concurrency):
//   findByIdForUpdate(id)                    pessimistic write lock on the batch
//                                            row; the single serialisation point
//                                            for every route that commits birds.
//   findTopByFarmIdOrderByBatchNumberDesc()  reads the latest run from the DB
//                                            instead of from an in-memory
//                                            farm.getBatches() collection.
//   maxBatchNumberByFarmId(farmId)           next-run number, computed in SQL.
// ============================================================================
package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.dto.analytics.LocationBatchCountRow;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BatchRepository extends JpaRepository<Batch, Long> {

    List<Batch> findByStatusAndIsStartedTrue(BatchStatus status);

    List<Batch> findByFarmerIdOrderByCreatedDateDesc(Long farmerId);

    // Paged, at the DB level rather than by slicing farm.getBatches() in
    // memory: a farm accumulates one row per run forever, and the inventory
    // page only ever renders 6 of them. Sorting is left to the caller's
    // Pageable so the controller's @PageableDefault stays the single place
    // that decides card order.
    Page<Batch> findByFarmId(Long farmId, Pageable pageable);

    boolean existsByFarmerIdAndIsStartedTrueAndStatus(Long farmerId, BatchStatus status);

    // Used by BatchServiceImpl.demoteFarmerIfNoActiveBatchesRemain -- unlike
    // existsByFarmerIdAndIsStartedTrueAndStatus above, this also counts a
    // batch that's admin-approved but not started yet (isStarted=false).
    // Without this, a farmer with an approved-and-waiting batch could get
    // demoted PAID->FREE the moment an unrelated OTHER batch of theirs gets
    // stopped, then get blocked from starting the very batch that's still
    // legitimately waiting on them (403 on POST /api/v1/batches/*/start).
    boolean existsByFarmerIdAndStatusAndAdminApprovedAtIsNotNull(Long farmerId, BatchStatus status);

    long countByFarmerId(Long farmerId);

    /**
     * The farm's most recent run, read from the database.
     *
     * <p>Replaces {@code farm.getBatches().stream().max(...)} in
     * FarmServiceImpl. The in-memory form reads a collection loaded at the top
     * of the request, so a batch inserted by a concurrent transaction is
     * invisible to it -- which is half of how two "batch 3" rows used to get
     * created on one farm.
     */
    Optional<Batch> findTopByFarmIdOrderByBatchNumberDesc(Long farmId);

    /**
     * Highest batch number on a farm, or 0 when it has no runs yet.
     *
     * <p>Computed in SQL and COALESCEd, so the "next run is max + 1"
     * arithmetic never has to deal with either an empty collection or a null.
     */
    @Query("SELECT COALESCE(MAX(b.batchNumber), 0) FROM Batch b WHERE b.farm.id = :farmId")
    int maxBatchNumberByFarmId(@Param("farmId") Long farmId);

    /**
     * Pessimistic write lock on a batch row. THE serialisation point for
     * everything that can commit birds out of a flock.
     *
     * <h2>Why every sell route needs this</h2>
     *
     * <p>createPost, submitOffer, addOfflineSale and accept all do the same
     * read-then-write on shared state: read {@code sellableCount(batch)},
     * validate against it, insert a row that changes it. Two of them running at
     * once both read "100 available", both pass, both commit -- 200 birds
     * promised out of a 100-bird flock. No UNIQUE constraint can express "sum
     * of commitments across five tables must not exceed a computed physical
     * count", so the check has to be serialised by a lock, exactly as
     * LicenseGuard.assertCapacityFits serialises the licence capacity sum.
     *
     * <h2>Lock ordering -- read this before adding a call site</h2>
     *
     * <p>ALWAYS take the batch lock BEFORE any sales-post lock. Two sellers
     * accepting orders on different posts backed by the same batch used to
     * deadlock: A locked post 1 then wrote post 2 through
     * closeListingsIfSoldOut, while B locked post 2 then wrote post 1.
     * Acquiring the shared batch row first gives every path one common entry
     * point and removes the cycle.
     *
     * <p>Must be called inside the transaction that also performs the write, or
     * the lock is released before the thing it is protecting.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Batch b WHERE b.id = :id")
    Optional<Batch> findByIdForUpdate(@Param("id") Long id);

    // Grouped by the owning farmer's normalized location -- see
    // UserRepository.countUsersByLocationAccountTypeAndRole for the same
    // normalization rule.
    @Query("SELECT new com.poultry.broiler_farming_system.dto.analytics.LocationBatchCountRow(" +
            "COALESCE(NULLIF(UPPER(TRIM(b.farmer.location)), ''), 'UNSPECIFIED'), COUNT(b)) " +
            "FROM Batch b " +
            "WHERE b.status = com.poultry.broiler_farming_system.entity.enums.BatchStatus.ACTIVE " +
            "GROUP BY COALESCE(NULLIF(UPPER(TRIM(b.farmer.location)), ''), 'UNSPECIFIED')")
    List<LocationBatchCountRow> countActiveBatchesByLocation();
}
