package com.poultry.broiler_farming_system.service.estimation;

import com.poultry.broiler_farming_system.dto.estimation.BatchEstimationResponse;
import com.poultry.broiler_farming_system.dto.estimation.SaveBatchEstimationRequest;
import com.poultry.broiler_farming_system.entity.Batch;

public interface BatchEstimationPriceService {

    /** Current saved state for a batch: locked=false + empty fields if nothing saved yet, otherwise the full saved estimation. */
    BatchEstimationResponse getEstimation(Long batchId, Long farmerId);

    /**
     * Manual lock, kept for a farmer/batch that somehow reaches this batch's
     * estimate page without one already existing -- in ordinary operation
     * every batch is auto-snapshotted at {@link #snapshotPriceConfigForBatch}
     * the moment it starts, so this rejects with "already saved" far more
     * often than it succeeds. Still rejects if the batch is already locked,
     * same one-estimate-per-batch rule either path enforces.
     */
    BatchEstimationResponse lockEstimation(Long batchId, Long farmerId);

    /**
     * Adjusts an already-locked batch's feed bag / medicine bottle prices as
     * real invoices come in. Requires the batch to be locked already -- this
     * never creates an estimate, so the one-estimate-per-batch rule holds.
     */
    BatchEstimationResponse updateEstimation(Long batchId, Long farmerId, SaveBatchEstimationRequest request);

    /**
     * Freezes the batch's estimated cost: copies the admin's current
     * feed/chick/medicine prices into EstimationBatchFeedPrice /
     * EstimationBatchMedicinePrice rows scoped to this batch. From this
     * point on, every reader of this batch's estimate (getEstimation,
     * BatchProfitServiceImpl, the estimation voucher) sees exactly these
     * frozen figures -- an admin editing prices afterward has no effect on
     * THIS batch, only on batches that start after the change.
     *
     * <p>Idempotent: a batch that already has a saved estimate (whether from
     * an earlier call to this method, or a farmer's own manual
     * {@link #lockEstimation}) is left untouched rather than raising an
     * error, so a retried startBatch() can call this safely. Called from two
     * places: BatchServiceImpl.startBatch() itself, for a batch starting from
     * now on, and {@link #backfillPriceSnapshotsForActiveBatches()}, once,
     * for batches that were already active when this feature shipped.
     */
    void snapshotPriceConfigForBatch(Batch batch);

    /**
     * One-time startup catch-up: snapshots every ACTIVE, already-started
     * batch that doesn't have a saved estimate yet -- i.e. every batch that
     * was already running before per-batch auto-snapshotting shipped. Their
     * true day-1 prices were never versioned, so whatever the admin's config
     * holds at the moment this runs becomes their frozen baseline going
     * forward; that is the best available substitute for history that was
     * never recorded, not a reconstruction of it.
     *
     * <p>Per-batch failures are caught and logged internally, not
     * propagated, so one bad batch can't stop the rest from being
     * backfilled -- see StartupCatchUpRunner, which calls this once on
     * ApplicationReadyEvent.
     */
    void backfillPriceSnapshotsForActiveBatches();
}
