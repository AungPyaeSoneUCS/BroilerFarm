package com.poultry.broiler_farming_system.dto.batch;

import java.util.List;

/**
 * ကျန်ရှိ ကြက်ကောင်ရေ for one ကြက်ခြံ, summed across the batches it currently
 * has running.
 *
 * <p>Only ACTIVE batches are counted. A finished run's birds have been sold or
 * closed out, so folding them into a "how many birds do I have right now"
 * figure would inflate it -- which is the whole question this answers.
 *
 * <p>The totals skip any batch whose own count is unknown rather than treating
 * it as zero, and {@code batchesWithUnknownCount} says how many were skipped so
 * the UI can mark the total incomplete instead of presenting a short number as
 * exact.
 */
public record FarmLiveStockResponse(
        Long farmId,
        String farmName,
        Integer totalLiveCount,
        Integer totalInitialCount,
        Integer totalMortalityCount,
        int activeBatchCount,
        int batchesWithUnknownCount,
        List<BatchLiveStockResponse> batches
) {
}
