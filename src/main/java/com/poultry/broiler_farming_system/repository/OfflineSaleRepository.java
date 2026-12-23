package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.OfflineSale;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface OfflineSaleRepository extends JpaRepository<OfflineSale, Long> {

    List<OfflineSale> findByBatchIdOrderBySaleDateDescIdDesc(Long batchId);

    // COALESCE so an empty batch yields 0/0 rather than null -- these feed
    // straight into the profit arithmetic.
    @Query("SELECT COALESCE(SUM(s.quantity), 0) FROM OfflineSale s WHERE s.batch.id = :batchId")
    int sumQuantityByBatchId(@Param("batchId") Long batchId);

    @Query("SELECT COALESCE(SUM(s.totalAmount), 0) FROM OfflineSale s WHERE s.batch.id = :batchId")
    BigDecimal sumTotalAmountByBatchId(@Param("batchId") Long batchId);

    void deleteByBatchId(Long batchId);
}
