package com.poultry.broiler_farming_system.dto.medicineschedule;

import java.math.BigDecimal;

/**
 * A single medicine due today, for Section A's instruction line.
 *
 * <p>dose/unit were always here but were never rendered by
 * medicine-schedule-page.js. liveBirdCount and dailyLogMissingToday are new:
 * they come straight off the 07:00 snapshot in {@code medication_task_logs},
 * so the flock size shown beside a dose is the exact number that dose was
 * computed from -- never a freshly re-resolved count that could disagree with
 * it.
 */
public record TodayMedicineItem(
        String name,
        String note,
        BigDecimal dose,
        String unit,
        // MedicationTaskLog.liveBirdCountAtTrigger -- birds alive when the
        // 07:00 sweep scaled this dose.
        Integer liveBirdCount,
        // True when that count did NOT come from today's own daily log
        // (Day-1 arrival-count fallback, or an earlier day's log because the
        // farmer hasn't submitted today's mortality yet).
        boolean dailyLogMissingToday,
        // Litres of water to dilute this dose into, scaled to liveBirdCount by
        // the same ratio. Null when the admin configured no water volume for
        // this age range -- the frontend then drops the dilution clause from
        // the instruction sentence rather than printing zero litres.
        BigDecimal waterVolume
) {
}
