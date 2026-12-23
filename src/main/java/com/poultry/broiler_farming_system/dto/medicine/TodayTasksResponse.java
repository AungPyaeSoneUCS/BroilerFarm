package com.poultry.broiler_farming_system.dto.medicine;

import java.util.List;

/**
 * Wraps the farmer's today's-tasks list together with the batch's current
 * daily mortality figure, so the evening-confirmation form can prefill
 * accurately across sessions/devices. dailyMortalityCount/currentLiveBirdCount
 * are null when no DailyLog has been recorded for the batch yet today.
 */
public record TodayTasksResponse(
        List<MedicationTaskResponse> tasks,
        Integer dailyMortalityCount,
        Integer currentLiveBirdCount
) {
}
