package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.LicenseRenewalRequest;
import com.poultry.broiler_farming_system.entity.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LicenseRenewalRequestRepository extends JpaRepository<LicenseRenewalRequest, Long> {

    List<LicenseRenewalRequest> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);

    List<LicenseRenewalRequest> findByStatusOrderByCreatedAtAsc(RequestStatus status);

    /**
     * Guards against a farmer queueing several renewals for one licence, which
     * would let two admins approve two different expiry dates for the same
     * document.
     */
    boolean existsByLicenseIdAndStatus(Long licenseId, RequestStatus status);

    long countByStatus(RequestStatus status);
}
