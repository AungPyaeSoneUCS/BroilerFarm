package com.poultry.broiler_farming_system.dto.medicine;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MedicineEstimateResponse(
        Long batchId,
        Long batchAlarmId,
        String medicineName,
        LocalDate logDate,
        Integer remainingChickenCount,
        BigDecimal dosagePerBird,
        String unit,
        BigDecimal calculatedQuantity,
        BigDecimal pricePerUnitUsed,
        boolean userPriceOverridden,
        BigDecimal estimatedCost,
        // Day-range/schedule and mixing/instruction note for this medicine
        // (medicine.<NORM>.start_day / .end_day / .note in
        // system_configurations). All optional/nullable. A medicine is due
        // every day from startDay to endDay inclusive -- see
        // MedicationTaskServiceImpl.isDueToday().
        Integer startDay,
        Integer endDay,
        String instructionNote,
        // true when this estimate is NOT based on today's own daily log --
        // either no daily log has ever been recorded yet (Day 1, before the
        // farmer's evening submission, falls back to the batch's
        // initialChickenCount) or the most recent log on file is from an
        // earlier date (farmer missed logging today; falls back to that
        // last-known count). See
        // MedicineEstimationServiceImpl.resolveLiveBirdCount().
        boolean dailyLogMissingToday,
        // Litres of water for dilution. adminWaterVolume is the admin's
        // flock-wide baseline for the SELECTED age range (medicine.<NORM>.
        // R<n>.water_volume); calculatedWaterVolume is that baseline scaled to
        // this batch's live bird count by the same benchmarkBatchSize ratio the
        // dose uses, so the mix strength stays constant as the flock shrinks.
        // BOTH are null when the admin left water volume blank for this range
        // -- null means "not configured", which is deliberately NOT the same as
        // zero litres and must not be rendered as such.
        BigDecimal adminWaterVolume,
        BigDecimal calculatedWaterVolume
) {
}
