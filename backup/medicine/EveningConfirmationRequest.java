package com.poultry.broiler_farming_system.dto.medicine;

import java.util.List;

/**
 * Payload for the single combined 17:00 form. A batch can have more than one
 * medicine DUE on the same day (e.g. a vitamin + an antibiotic), so this
 * accepts a list of task ids rather than one -- the farmer checks off
 * whichever ones they actually gave, and the mortality count is entered once
 * for the whole batch/day, not per medicine.
 *
 * Example JSON:
 * {
 *   "batchId": 42,
 *   "taskIds": [101, 102],
 *   "dailyMortalityCount": 3,
 *   "notes": "Gave both in the morning feed"
 * }
 */
public record EveningConfirmationRequest(
        Long batchId,
        List<Long> taskIds,
        Integer dailyMortalityCount,
        String notes
) {
}
