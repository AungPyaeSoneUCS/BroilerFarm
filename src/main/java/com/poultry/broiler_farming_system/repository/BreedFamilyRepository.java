package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.BreedFamily;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BreedFamilyRepository extends JpaRepository<BreedFamily, Long> {

    // Tab-strip order: the admin's chosen position, then name so equal
    // positions (the default 0) still come out in a stable order.
    List<BreedFamily> findAllByOrderByDisplayOrderAscNameAsc();

    // Case-insensitive so "ကြက်မဲ" cannot be added twice with different
    // casing on the Latin-script families an admin might add later.
    Optional<BreedFamily> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
