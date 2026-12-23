package com.poultry.broiler_farming_system.dto.medicine;

/**
 * Ad-hoc calculator request: estimate how much of a medicine is needed for a
 * batch right now, based on its latest daily log.
 */
public record MedicineEstimateRequest(
        Long batchId,
        String medicineName
) {
}
