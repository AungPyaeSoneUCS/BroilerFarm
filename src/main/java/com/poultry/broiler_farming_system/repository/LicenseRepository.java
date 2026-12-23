// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/repository/LicenseRepository.java
// REPLACES the existing file. Only addition: countByStatus.

package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.License;
import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface LicenseRepository extends JpaRepository<License, Long> {

    List<License> findByFarmerIdOrderByExpiryDateDesc(Long farmerId);

    List<License> findByFarmerId(Long farmerId);

    Optional<License> findByLicenseNo(String licenseNo);

    boolean existsByLicenseNo(String licenseNo);

    /**
     * Backs the sidebar's pending-verification badge.
     *
     * <p>A real SQL COUNT, not {@code findAll().size()}. The badge is refreshed
     * on every admin page every 30 seconds, so the difference is between one
     * cheap aggregate and dragging every licence row in the system across the
     * wire and through Hibernate on a timer, forever.
     *
     * <p>Reads the STORED status column, which is correct here and not elsewhere.
     * PENDING_VERIFICATION is a genuine stored state that only an admin decision
     * moves -- unlike ACTIVE, whose truth depends on today's date and must go
     * through LicenseGuard.effectiveStatus(). Counting ACTIVE this way would
     * over-report until the nightly sweep ran; counting PENDING_VERIFICATION
     * cannot drift.
     */
    long countByStatus(LicenseStatus status);

    /**
     * Pessimistic write lock, for the capacity allocation check.
     *
     * <p>"Sum of child farm capacities must not exceed this licence's capacity"
     * is a read-then-write on shared state, and no UNIQUE constraint can
     * express it. Two concurrent farm registrations both reading "800 of 2,000
     * used" would both conclude a 1,000-bird farm fits. Locking the licence row
     * serialises them so the second sees the first's result.
     *
     * <p>Must be called inside the transaction that also inserts the farm, or
     * the lock is released before the write it is protecting.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM License l WHERE l.id = :id")
    Optional<License> findByIdForUpdate(@Param("id") Long id);

    /**
     * Licences the nightly sweep should flip to EXPIRED.
     *
     * <p>Filtered on status so an already-EXPIRED row is not rewritten every
     * night -- that would append a duplicate history row daily and drown the
     * real changes.
     */
    @Query("""
           SELECT l FROM License l
            WHERE l.status = :active
              AND l.expiryDate < :today
           """)
    List<License> findLapsed(@Param("active") LicenseStatus active, @Param("today") LocalDate today);

    /** For the expiry-warning notification. */
    @Query("""
           SELECT l FROM License l
            WHERE l.status = :active
              AND l.expiryDate BETWEEN :today AND :horizon
           """)
    List<License> findExpiringBetween(@Param("active") LicenseStatus active,
                                      @Param("today") LocalDate today,
                                      @Param("horizon") LocalDate horizon);
}
