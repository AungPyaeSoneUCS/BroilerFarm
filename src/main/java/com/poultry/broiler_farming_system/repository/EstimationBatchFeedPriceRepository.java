package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.EstimationBatchFeedPrice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EstimationBatchFeedPriceRepository extends JpaRepository<EstimationBatchFeedPrice, Long> {

    Optional<EstimationBatchFeedPrice> findByBatchId(Long batchId);

    boolean existsByBatchId(Long batchId);
}
