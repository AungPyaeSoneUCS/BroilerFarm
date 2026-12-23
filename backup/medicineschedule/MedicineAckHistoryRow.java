package com.poultry.broiler_farming_system.dto.medicineschedule;

import java.time.LocalDate;

/** One row of Section A's history popup: a date and whether it was done. */
public record MedicineAckHistoryRow(
        LocalDate date,
        boolean done
) {
}
