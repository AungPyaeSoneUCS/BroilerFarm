package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateRequest;
import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateResponse;

public interface MedicineEstimationService {

    /** Farmer-facing ad-hoc calculator: how much of a medicine is needed right now. */
    MedicineEstimateResponse estimate(Long callerId, MedicineEstimateRequest request);

    /**
     * System-initiated estimate for the 07:00 sweep -- same calculation as
     * {@link #estimate}, without an ownership check since the caller is the
     * scheduler, not a user request. REQUIRES_NEW; see the impl's javadoc.
     */
    MedicineEstimateResponse estimateForBatchAndMedicine(Long batchId, String medicineName);
}
