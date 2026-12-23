package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.EstimationMedicineConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EstimationMedicineConfigRepository extends JpaRepository<EstimationMedicineConfig, Long> {

    List<EstimationMedicineConfig> findAllByOrderByMedicineNameAsc();

    boolean existsByMedicineNameIgnoreCaseAndIdNot(String medicineName, Long id);

    boolean existsByMedicineNameIgnoreCase(String medicineName);

    // NEW: used by MedicineEstimationServiceImpl.resolveFormula() to read
    // unit + price_per_unit for the dosage-config ratio calculation, now
    // that the dosage-config admin page no longer stores its own copies of
    // those two fields.
    Optional<EstimationMedicineConfig> findByMedicineNameIgnoreCase(String medicineName);
}