package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.DailyLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DailyLogRepository extends JpaRepository<DailyLog, Long> {

    // All calculators must compute strictly off the latest record for a batch.
    Optional<DailyLog> findTopByBatchIdOrderByLogDateDesc(Long batchId);

    boolean existsByBatchIdAndLogDate(Long batchId, LocalDate logDate);

    Optional<DailyLog> findByBatchIdAndLogDate(Long batchId, LocalDate logDate);

    List<DailyLog> findByBatchIdOrderByLogDateDesc(Long batchId);

    /**
     * Latest log STRICTLY BEFORE the given date. Used by DailyLogServiceImpl to
     * validate a submitted/edited log against the PREVIOUS day's count, not the
     * row being written itself -- see that class for why
     * findTopByBatchIdOrderByLogDateDesc cannot be reused for the same check.
     */
    Optional<DailyLog> findTopByBatchIdAndLogDateBeforeOrderByLogDateDesc(Long batchId, LocalDate logDate);
}
