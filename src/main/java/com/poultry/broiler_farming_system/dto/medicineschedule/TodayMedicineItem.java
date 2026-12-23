package com.poultry.broiler_farming_system.dto.medicineschedule;

import java.math.BigDecimal;

/** A single medicine due today, for Section A's instruction line. */
public record TodayMedicineItem(
        String name,
        String note,
        BigDecimal dose,
        String unit,
        // MedicationTaskLog.liveBirdCountAtTrigger -- birds alive when the
        // 07:00 sweep scaled this dose.
        Integer liveBirdCount,
        boolean dailyLogMissingToday,
        // Litres of water to dilute this dose into. Null when the admin
        // configured no water volume for this age range.
        BigDecimal waterVolume
) {
}
