package com.poultry.broiler_farming_system.dto.medicineschedule;

import java.time.LocalDate;

/**
 * One card on the Medicine Schedule page: an active farm and its current
 * running batch.
 *
 * <p>startDate lets the frontend build the mortality-history day range so
 * missing days can render as "-".
 *
 * <h2>Two counts, and why the card cannot get away with one</h2>
 *
 * <p>This page does two unrelated jobs with a bird count, and they need
 * different numbers:
 *
 * <ul>
 *   <li><b>Section A (medicine)</b> asks "how many birds will drink this?"
 *       Birds already sold and collected will not, so the dose is scaled by
 *       {@code presentChickenCount}.</li>
 *   <li><b>Section B (mortality)</b> asks "what do I subtract today's deaths
 *       from?" That has to be {@code currentChickenCount}: the daily log is the
 *       flock's MORTALITY ledger, and DailyLogServiceImpl enforces that a log's
 *       remaining count never exceeds the previous log's. Feeding it a
 *       sale-adjusted figure would book every sold bird as dead.</li>
 * </ul>
 *
 * <p>Serving only currentChickenCount is what produced the reported symptom: a
 * card reading 1000 directly above a dose line reading "calculated for 500
 * birds". Neither was wrong; they were answering different questions with the
 * same label.
 */
public record ActiveFarmCardResponse(
        Long farmId,
        String farmName,
        Long batchId,
        Integer batchNumber,

        /**
         * Birds ALIVE per the farmer's record: the latest DailyLog remaining
         * count, falling back to the batch's initial count when no log exists
         * yet. Mortality-adjusted, NOT sale-adjusted.
         *
         * <p>This is the mortality form's baseline and must stay that way.
         */
        Integer currentChickenCount,

        /**
         * Birds PHYSICALLY PRESENT: {@code currentChickenCount} minus everything
         * already sold and handed over. This is what the card displays and what
         * the dose is scaled by, so the two finally agree.
         *
         * <p>Equal to currentChickenCount until the first sale, which is why
         * the discrepancy only ever showed up on batches past day 40.
         */
        Integer presentChickenCount,

        LocalDate startDate,
        // true when this farm has at least one pending task today: medicine
        // due but not acked, or today's mortality log not yet submitted.
        // Drives the yellow bell on the card.
        boolean hasNotification
) {
}
