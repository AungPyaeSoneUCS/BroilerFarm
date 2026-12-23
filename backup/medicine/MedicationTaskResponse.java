package com.poultry.broiler_farming_system.dto.medicine;

import com.poultry.broiler_farming_system.entity.enums.MedicationTaskStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record MedicationTaskResponse(
        Long id,
        Long batchId,
        String batchName,
        Long batchAlarmId,
        LocalDate taskDate,
        String medicineName,
        String unit,
        Integer liveBirdCountAtTrigger,
        BigDecimal calculatedDose,
        String instructionNote,
        MedicationTaskStatus status,
        LocalDateTime completedAt,
        LocalDateTime snoozedUntil,
        Integer snoozeCount,
        // true when liveBirdCountAtTrigger/calculatedDose were computed
        // without today's own daily log (Day-1 arrival-count fallback, or
        // "last known data" from an earlier day) -- see
        // MedicationTaskLog.dailyLogMissingToday.
        boolean dailyLogMissingToday,
        // Litres of water the dose is diluted into, scaled to
        // liveBirdCountAtTrigger by the same ratio as calculatedDose. Null when
        // the admin configured no water volume for this medicine's age range --
        // "not configured", never "zero litres".
        BigDecimal calculatedWaterVolume
) {
}
