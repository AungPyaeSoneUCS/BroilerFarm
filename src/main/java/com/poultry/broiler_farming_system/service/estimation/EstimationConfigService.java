package com.poultry.broiler_farming_system.service.estimation;

import com.poultry.broiler_farming_system.dto.estimation.EstimationConfigResponse;
import com.poultry.broiler_farming_system.dto.estimation.MedicineConfigResponse;
import com.poultry.broiler_farming_system.dto.estimation.UpdateBaseConfigRequest;
import com.poultry.broiler_farming_system.dto.estimation.UpsertMedicineConfigRequest;

import java.util.List;

public interface EstimationConfigService {

    /** Read-only: current feed/chick base config + all medicines. Used by both admin UI and farmer calculator. */
    EstimationConfigResponse getConfig();

    /** Admin: update the singleton feed/chick price config (per-bag prices, bags-per-1000 rates, benchmark size). */
    EstimationConfigResponse updateBaseConfig(Long adminId, UpdateBaseConfigRequest request);

    List<MedicineConfigResponse> listMedicines();

    MedicineConfigResponse createMedicine(UpsertMedicineConfigRequest request);

    MedicineConfigResponse updateMedicine(Long medicineConfigId, UpsertMedicineConfigRequest request);

    // Refuses (ResourceInUseException, 409) rather than cascading when any
    // batch has already locked in a price against this medicine -- that is
    // frozen farmer cost history, not disposable config. Edit the medicine
    // instead if it needs to change.
    void deleteMedicine(Long medicineConfigId);
}
