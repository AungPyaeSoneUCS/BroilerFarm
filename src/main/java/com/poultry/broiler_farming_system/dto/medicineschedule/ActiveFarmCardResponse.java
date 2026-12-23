package com.poultry.broiler_farming_system.dto.medicineschedule;

import java.time.LocalDate;

/**
 * One card on the Medicine Schedule page: an active farm and its current
 * running batch.
 *
 * <p>Section A (medicine) asks "how many birds will drink this?" -- scaled by
 * presentChickenCount. Section B (mortality) asks "what do I subtract today's
 * deaths from?" -- that has to be currentChickenCount, the flock's mortality
 * ledger.
 */
public record ActiveFarmCardResponse(
        Long farmId,
        String farmName,
        Long batchId,
        Integer batchNumber,
        Integer currentChickenCount,
        Integer presentChickenCount,
        LocalDate startDate,
        // true when this farm has at least one pending task today: medicine
        // due but not acked, or today's mortality log not yet submitted.
        boolean hasNotification
) {
}
