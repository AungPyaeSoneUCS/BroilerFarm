package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.MedicationTaskLog;
import com.poultry.broiler_farming_system.entity.enums.MedicationTaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MedicationTaskLogRepository extends JpaRepository<MedicationTaskLog, Long> {

    boolean existsByBatchAlarmIdAndTaskDate(Long batchAlarmId, LocalDate taskDate);

    Optional<MedicationTaskLog> findByBatchAlarmIdAndTaskDate(Long batchAlarmId, LocalDate taskDate);

    List<MedicationTaskLog> findByBatchIdAndTaskDate(Long batchId, LocalDate taskDate);

    List<MedicationTaskLog> findByBatchIdAndTaskDateAndStatus(Long batchId, LocalDate taskDate, MedicationTaskStatus status);

    // Used by the 17:00 job -- everything still DUE that got a morning push
    // and needs the evening reminder.
    List<MedicationTaskLog> findByTaskDateAndStatus(LocalDate taskDate, MedicationTaskStatus status);

    // Used by the midnight sweep -- anything from *any* past date still DUE
    // (guards against the sweep itself missing a night, e.g. a deploy).
    List<MedicationTaskLog> findByStatusAndTaskDateBefore(MedicationTaskStatus status, LocalDate date);

    List<MedicationTaskLog> findByBatchIdOrderByTaskDateDesc(Long batchId);

    // Admin compliance dashboard.
    List<MedicationTaskLog> findByStatusAndTaskDateBetweenOrderByTaskDateDesc(
            MedicationTaskStatus status, LocalDate from, LocalDate to);

    List<MedicationTaskLog> findByTaskDateBetweenOrderByTaskDateDesc(LocalDate from, LocalDate to);
}
