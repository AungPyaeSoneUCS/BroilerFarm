package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.MedicineScheduleAck;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MedicineScheduleAckRepository extends JpaRepository<MedicineScheduleAck, Long> {

    Optional<MedicineScheduleAck> findByBatchIdAndAckDate(Long batchId, LocalDate ackDate);

    List<MedicineScheduleAck> findByBatchIdOrderByAckDateDesc(Long batchId);
}
