package com.poultry.broiler_farming_system.dto.medicine;

import java.util.List;

/**
 * Payload for the single combined 17:00 form. A batch can have more than one
 * medicine DUE on the same day, so this accepts a list of task ids rather
 * than one; the mortality count is entered once for the whole batch/day.
 */
public record EveningConfirmationRequest(
        Long batchId,
        List<Long> taskIds,
        Integer dailyMortalityCount,
        String notes
) {
}
