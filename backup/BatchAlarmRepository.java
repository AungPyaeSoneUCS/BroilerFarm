package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.BatchAlarm;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BatchAlarmRepository extends JpaRepository<BatchAlarm, Long> {

    List<BatchAlarm> findByBatchIdAndIsCompletedFalse(Long batchId);

    List<BatchAlarm> findByBatchIdOrderByScheduledTimeAsc(Long batchId);

    // Used by MedicationTaskServiceImpl.generateAndNotifyMorningTasks() to
    // find (or determine the absence of) the auto-provisioned bookkeeping
    // row for a given (batch, admin-configured medicine) pair -- a farmer
    // never explicitly creates this row anymore; it's lazily provisioned
    // the first time that medicine is actually due for that batch.
    Optional<BatchAlarm> findByBatchIdAndMedicineNameIgnoreCase(Long batchId, String medicineName);
}
