// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/repository/FarmRepository.java
//
// CHANGES:
//   P0  sumFarmCapacityByLicenseId(licenseId, excludingFarmId)  -- called by
//       LicenseGuard.allocatedCapacity(); did not exist, so LicenseGuard did
//       not compile.
//   P0  countByLicenseId(licenseId)  -- called by LicenseServiceImpl twice
//       (the revoke log line and LicenseResponse.farmCount); did not exist.
//   P1  findByIdForUpdate(id)  -- pessimistic row lock, so two concurrent
//       "start next batch" calls on one farm cannot both compute the same
//       next batch number.
// ============================================================================
package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.Farm;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FarmRepository extends JpaRepository<Farm, Long> {

    List<Farm> findByFarmerIdOrderByCreatedDateDesc(Long farmerId);

    // One page of a farmer's own farms, for the My Farms grid (6 per page).
    // Ordering comes from the Pageable's Sort rather than the method name: a
    // ...OrderByCreatedDateDesc suffix here would clash with the List-returning
    // finder above, which Java cannot overload on return type alone.
    Page<Farm> findByFarmerId(Long farmerId, Pageable pageable);

    List<Farm> findByLicenseId(Long licenseId);

    /**
     * How many farms are registered under one licence.
     *
     * <p>Returned as {@code int} because {@code LicenseResponse.farmCount} is
     * an {@code int}; Spring Data narrows the count for us. Changing this to
     * {@code long} would break that record's constructor call in
     * LicenseServiceImpl.toResponse.
     */
    int countByLicenseId(Long licenseId);

    /**
     * Pessimistic write lock on a farm row.
     *
     * <p>Taken by {@code FarmServiceImpl.startNextBatch} so the read of
     * "highest existing batch number" and the insert of number+1 cannot
     * interleave with a second request doing the same thing. The UNIQUE key on
     * {@code (farm_id, batch_number)} is the real guarantee; this lock is what
     * turns a raw constraint-violation stack trace into an orderly wait.
     *
     * <p>Must be called inside the transaction that also inserts the batch, or
     * the lock is released before the write it is protecting.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM Farm f WHERE f.id = :id")
    Optional<Farm> findByIdForUpdate(@Param("id") Long id);

    // ---- licence allocation -------------------------------------------------

    /**
     * Total farm capacity allocated under a licence.
     *
     * <p>COALESCEd so a licence with no farms yet returns 0 rather than null --
     * an unboxed null here would NPE inside the capacity guard, i.e. at exactly
     * the moment the FIRST farm on a new licence is registered.
     */
    @Query("SELECT COALESCE(SUM(f.farmCapacity), 0) FROM Farm f WHERE f.license.id = :licenseId")
    int sumFarmCapacityByLicenseId(@Param("licenseId") Long licenseId);

    /** Same, ignoring one farm -- for editing an existing allocation. */
    @Query("SELECT COALESCE(SUM(f.farmCapacity), 0) FROM Farm f "
            + "WHERE f.license.id = :licenseId AND f.id <> :excludingFarmId")
    int sumFarmCapacityByLicenseIdExcluding(@Param("licenseId") Long licenseId,
                                            @Param("excludingFarmId") Long excludingFarmId);

    /**
     * The signature LicenseGuard.allocatedCapacity calls: pass the farm's id
     * when editing an existing allocation, null when creating a new one.
     *
     * <p>Written as a default method that branches, rather than one query with
     * {@code (:excludingFarmId IS NULL OR f.id <> :excludingFarmId)}. That
     * inline form makes Hibernate infer the type of a NULL-valued parameter,
     * which it does inconsistently across versions and dialects -- and a
     * capacity check that silently returns the wrong sum is exactly the failure
     * this guard exists to prevent. Two unambiguous queries cost nothing.
     */
    default int sumFarmCapacityByLicenseId(Long licenseId, Long excludingFarmId) {
        return excludingFarmId == null
                ? sumFarmCapacityByLicenseId(licenseId)
                : sumFarmCapacityByLicenseIdExcluding(licenseId, excludingFarmId);
    }
}
