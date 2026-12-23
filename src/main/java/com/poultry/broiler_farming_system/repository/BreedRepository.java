package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.Breed;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BreedRepository extends JpaRepository<Breed, Long> {

    // Backs the per-family counts on the tab strip, and the in-use check
    // that stops a family being deleted out from under its breeds.
    long countByFamilyId(Long familyId);

    List<Breed> findByFamilyId(Long familyId);
}
