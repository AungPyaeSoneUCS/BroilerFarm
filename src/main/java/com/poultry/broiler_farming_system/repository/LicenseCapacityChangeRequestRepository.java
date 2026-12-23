package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.LicenseCapacityChangeRequest;
import com.poultry.broiler_farming_system.entity.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LicenseCapacityChangeRequestRepository
        extends JpaRepository<LicenseCapacityChangeRequest, Long> {

    List<LicenseCapacityChangeRequest> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);

    List<LicenseCapacityChangeRequest> findByStatusOrderByCreatedAtAsc(RequestStatus status);

    /** One open capacity request per licence -- see the renewal equivalent. */
    boolean existsByLicenseIdAndStatus(Long licenseId, RequestStatus status);

    long countByStatus(RequestStatus status);
}
