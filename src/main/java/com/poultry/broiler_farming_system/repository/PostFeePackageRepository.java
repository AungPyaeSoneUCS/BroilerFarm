package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.PostFeePackage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PostFeePackageRepository extends JpaRepository<PostFeePackage, Long> {

    List<PostFeePackage> findAllByOrderByDisplayOrderAsc();

    List<PostFeePackage> findByIsActiveTrueOrderByDisplayOrderAsc();
}
