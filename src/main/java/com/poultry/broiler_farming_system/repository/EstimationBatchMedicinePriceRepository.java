package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.EstimationBatchMedicinePrice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EstimationBatchMedicinePriceRepository extends JpaRepository<EstimationBatchMedicinePrice, Long> {

    List<EstimationBatchMedicinePrice> findByBatchId(Long batchId);

    Optional<EstimationBatchMedicinePrice> findByBatchIdAndMedicineConfigId(Long batchId, Long medicineConfigId);

    // Guards EstimationConfigServiceImpl.deleteMedicine(): a medicine config
    // with rows here is locked into real batches' frozen cost history, so
    // deleting it must be refused (not cascaded) whenever this is true.
    boolean existsByMedicineConfigId(Long medicineConfigId);
}
