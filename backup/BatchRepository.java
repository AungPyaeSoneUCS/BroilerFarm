package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.dto.analytics.LocationBatchCountRow;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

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