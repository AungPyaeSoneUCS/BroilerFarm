package com.poultry.broiler_farming_system.service.farm;

import com.poultry.broiler_farming_system.dto.batch.FarmLiveStockResponse;
import com.poultry.broiler_farming_system.dto.farm.CreateFarmRequest;
import com.poultry.broiler_farming_system.dto.farm.FarmResponse;
import org.springframework.data.domain.Page;

import java.util.List;

public interface FarmService {

    /**
     * The caller's farms, most recently created first, each with its batch
     * runs embedded (most recent batch first).
     */
    List<FarmResponse> listMyFarms(Long farmerId);

    /**
     * One page of the farmer's own farms, newest first — backs the My Farms
     * grid, which shows 6 per page.
     *
     * Kept alongside the full-list method above rather than replacing it: the
     * page's four summary tiles (total / running / awaiting / finished) are
     * derived from every farm the farmer owns, so that caller still needs the
     * unpaged view.
     *
     * @param page zero-based page index; negative values are treated as 0
     * @param size farms per page; non-positive falls back to the default of 6,
     *             and larger values are clamped to the internal cap
     */
    Page<FarmResponse> listMyFarms(Long farmerId, int page, int size);

    /**
     * Only the farms the caller currently has running, for the pickers that
     * should not offer finished ones.
     *
     * <p>"Currently running" is derived, not stored: Farm has no status column
     * of its own, so a farm counts as active exactly when it has at least one
     * ACTIVE batch. Each returned farm carries ONLY its ACTIVE batches, so a
     * caller can populate a farm picker and a batch picker from one response
     * without re-filtering.
     */
    List<FarmResponse> listMyActiveFarms(Long farmerId);

    /**
     * ကျန်ရှိ ကြက်ကောင်ရေ across the farm's currently running batches.
     *
     * <p>Reads the same live count the medicine dosage calculation scales
     * against (see LiveStockResolver), so the two figures can never disagree.
     * callerId must own the farm; ADMIN bypasses.
     */
    FarmLiveStockResponse getLiveStock(Long callerId, Long farmId);

    /**
     * Creates a farm and its first batch run (batch number 1). The batch is
     * not yet admin-approved or started -- the farmer must pay the premium
     * fee and get approval before "Start Batch", exactly as with any run.
     */
    FarmResponse createFarm(Long farmerId, CreateFarmRequest request);

    /**
     * Starts the next sequential batch run (number = current max + 1) on an
     * existing farm. Requires the farm's latest batch to already be finished
     * (COMPLETED or CANCELLED) so two runs never overlap. Like the first
     * batch, the new one must then go through premium payment + approval
     * before it can be started. callerId must own the farm (or be an Admin).
     */
    FarmResponse startNextBatch(Long callerId, Long farmId);
}
