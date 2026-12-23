package com.poultry.broiler_farming_system.dto.medicineschedule;

import java.time.LocalDate;
import java.util.List;

/**
 * Section A "today" payload: the batch's current age in days, the medicine(s)
 * due today (empty when nothing is due), and whether the farmer has already
 * tapped Done for today. batchAgeDays is null when the batch has no start date.
 *
 * <p>The three trailing fields describe the FROZEN basis every dose in
 * {@code medicines} was scaled by. They are read from the 07:00 snapshot in
 * {@code medication_task_logs}, not recomputed on page load -- so the number
 * the farmer sees here is the same one the morning push notification quoted,
 * even if mortality has been logged since. When nothing is due today there is
 * no snapshot to read, and these fall back to LiveStockResolver purely so the
 * page can still state a flock size.
 */
public record TodayMedicineResponse(
        Long batchId,
        Integer batchAgeDays,
        List<TodayMedicineItem> medicines,
        boolean hasMedicineToday,
        boolean done,
        // Birds the doses were scaled by. Null only when the batch has neither
        // a daily log nor an initial chicken count -- i.e. genuinely no number
        // to report, as opposed to a number that happens to be zero.
        Integer liveBirdCount,
        // log_date the count came from. Null means it came from the batch's
        // initial chicken count because no daily log exists yet.
        LocalDate liveBirdCountSourceDate,
        // True whenever liveBirdCountSourceDate is not today -- the frontend
        // shows a caution rather than presenting a stale figure as current.
        boolean dailyLogMissingToday
) {
}
