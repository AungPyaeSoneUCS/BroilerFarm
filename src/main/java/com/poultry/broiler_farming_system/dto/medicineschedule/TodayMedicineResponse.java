package com.poultry.broiler_farming_system.dto.medicineschedule;

import java.time.LocalDate;
import java.util.List;

/**
 * Section A "today" payload: the batch's current age in days, the medicine(s)
 * due today (empty when nothing is due), and whether the farmer has already
 * tapped Done for today. batchAgeDays is null when the batch has no start date.
 */
public record TodayMedicineResponse(
        Long batchId,
        Integer batchAgeDays,
        List<TodayMedicineItem> medicines,
        boolean hasMedicineToday,
        boolean done,
        // Birds the doses were scaled by. Null only when the batch has neither
        // a daily log nor an initial chicken count.
        Integer liveBirdCount,
        // log_date the count came from. Null means it came from the batch's
        // initial chicken count because no daily log exists yet.
        LocalDate liveBirdCountSourceDate,
        // True whenever liveBirdCountSourceDate is not today.
        boolean dailyLogMissingToday
) {
}
