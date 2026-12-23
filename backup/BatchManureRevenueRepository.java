package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.BatchManureRevenue;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BatchManureRevenueRepository extends JpaRepository<BatchManureRevenue, Long> {

    Optional<BatchManureRevenue> findByBatchId(Long batchId);

    void deleteByBatchId(Long batchId);
}
