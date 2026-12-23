package com.poultry.broiler_farming_system.dto.medicine;

import java.time.LocalDate;
import java.util.List;

public record EveningConfirmationResponse(
        Long batchId,
        LocalDate logDate,
        Long dailyLogId,
        Integer dailyMortalityCount,
        Integer newLiveBirdCount,
        List<MedicationTaskResponse> completedTasks
) {
}
