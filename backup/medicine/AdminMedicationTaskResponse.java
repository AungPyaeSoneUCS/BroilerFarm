package com.poultry.broiler_farming_system.dto.medicine;

public record AdminMedicationTaskResponse(
        MedicationTaskResponse task,
        Long farmerId,
        String farmerFullName,
        String farmerPhoneNumber
) {
}
