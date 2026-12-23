package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.LicenseHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Read and append only. There is intentionally no update or delete method here;
 * the history is evidence, and evidence that can be edited is not evidence.
 */
public interface LicenseHistoryRepository extends JpaRepository<LicenseHistory, Long> {

    List<LicenseHistory> findByLicenseIdOrderByVersionNoAsc(Long licenseId);

    List<LicenseHistory> findByLicenseIdOrderByVersionNoDesc(Long licenseId);
}
