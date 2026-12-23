package com.poultry.broiler_farming_system.dto.batch;

import java.time.LocalDate;

/**
 * ကျန်ရှိ ကြက်ကောင်ရေ for one running batch.
 *
 * <p>{@code liveCount} is null only when the batch has neither a daily log nor
 * an initial count -- there is genuinely no number, which is a different thing
 * from a flock that has reached zero. The UI shows "-" for the former and
 * "၀ ကောင်" for the latter, and must not collapse the two.
 */
public record BatchLiveStockResponse(
        Long batchId,
        Integer batchNumber,
        String batchName,
        Integer initialChickenCount,
        Integer liveCount,
        /** initial - live. Null whenever either side is unknown. */
        Integer totalMortalityCount,
        /** The log_date {@code liveCount} came from; null when it fell back to the initial count. */
        LocalDate lastLogDate,
        /** True when liveCount did not come from today's own log -- the figure is last-known, not current. */
        boolean logMissingToday
) {
}
