package com.poultry.broiler_farming_system.dto.medicine;

import java.util.List;

/**
 * Wraps the farmer's today's-tasks list together with the batch's current
 * daily mortality figure, so the evening-confirmation form can prefill
 * accurately EVEN across sessions/devices -- not just within the same
 * browser tab. Before this, the frontend only remembered the mortality
 * count it had itself just submitted (a page reload, different device, or
 * a second farmer account on the same batch had no way to see it), so a
 * second confirmation trip (e.g. for a different medicine due the same
 * day) risked silently resetting an already-correct count back to 0.
 *
 * dailyMortalityCount / currentLiveBirdCount are null when no DailyLog has
 * been recorded for the batch yet today -- the frontend falls back to its
 * own default (0) in that case, same as before.
 */
public record TodayTasksResponse(
        List<MedicationTaskResponse> tasks,
        Integer dailyMortalityCount,
        Integer currentLiveBirdCount
) {
}
