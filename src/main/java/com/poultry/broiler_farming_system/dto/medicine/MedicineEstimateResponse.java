package com.poultry.broiler_farming_system.dto.medicine;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MedicineEstimateResponse(
        Long batchId,
        String medicineName,
        LocalDate logDate,
        Integer remainingChickenCount,
        BigDecimal dosagePerBird,
        String unit,
        BigDecimal calculatedQuantity,
        // Day-range/schedule and mixing/instruction note for this medicine.
        // All optional/nullable. A medicine is due every day from startDay to
        // endDay inclusive -- see MedicationTaskServiceImpl.isDueToday().
        Integer startDay,
        Integer endDay,
        String instructionNote,
        // true when this estimate is NOT based on today's own daily log --
        // either no daily log has ever been recorded yet (Day 1, before the
        // farmer's evening submission, falls back to the batch's
        // initialChickenCount) or the most recent log on file is from an
        // earlier date (farmer missed logging today; falls back to that
        // last-known count).
        boolean dailyLogMissingToday,
        // Litres of water for dilution. adminWaterVolume is the admin's
        // flock-wide baseline for the selected age range; calculatedWaterVolume
        // is that baseline scaled to this batch's live bird count by the same
        // benchmarkBatchSize ratio the dose uses. BOTH are null when the admin
        // left water volume blank for this range -- null means "not
        // configured", deliberately not the same as zero litres.
        BigDecimal adminWaterVolume,
        BigDecimal calculatedWaterVolume
) {
}
