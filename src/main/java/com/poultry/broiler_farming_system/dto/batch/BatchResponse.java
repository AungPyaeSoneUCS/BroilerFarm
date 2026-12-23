package com.poultry.broiler_farming_system.dto.batch;

import com.poultry.broiler_farming_system.entity.enums.BatchStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record BatchResponse(
        Long id,
        Long farmerId,
        Long farmId,
        Integer batchNumber,
        String batchName,
        Integer initialChickenCount,
        Integer cycleDurationDays,
        Boolean isStarted,
        LocalDate startDate,
        BatchStatus status,
        LocalDateTime createdDate,
        // Flock age in days before ANY bird from this batch may be sold or
        // listed -- app.batch.min-sell-age-days, the same value
        // BatchAvailabilityService.requireOldEnoughToSell() enforces.
        //
        // Sent to the client so the "ရောင်းရန်အသင့်" badge on the My Farms page
        // cannot drift from the rule that actually blocks the sale. It already
        // had: my-batches-page.js carried its own READY_TO_SELL_DAY = 42 while
        // the backend gate was a different number, so the badge appeared on a
        // day selling was still refused.
        Integer minSellAgeDays
) {
}
