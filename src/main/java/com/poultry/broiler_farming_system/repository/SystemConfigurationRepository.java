package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.SystemConfiguration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SystemConfigurationRepository extends JpaRepository<SystemConfiguration, Long> {

    Optional<SystemConfiguration> findByConfigKey(String configKey);

    // Used by MedicineEstimationServiceImpl.findRangeTags() to enumerate every
    // medicine.<NORM>.R<n>.* dosage-range key for one medicine, and by the
    // admin dosage-config tab to read/group them client-side.
    List<SystemConfiguration> findByConfigKeyStartingWith(String prefix);
}
