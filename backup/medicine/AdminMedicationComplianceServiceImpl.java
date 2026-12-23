package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.AdminMedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.BatchComplianceSummaryResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicationTaskResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.MedicationTaskLog;
import com.poultry.broiler_farming_system.entity.enums.MedicationTaskStatus;
import com.poultry.broiler_farming_system.repository.MedicationTaskLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminMedicationComplianceServiceImpl implements AdminMedicationComplianceService {

    private final MedicationTaskLogRepository medicationTaskLogRepository;

    @Override
    public List<AdminMedicationTaskResponse> listTasks(MedicationTaskStatus status, LocalDate from, LocalDate to) {
        List<MedicationTaskLog> tasks = status != null
                ? medicationTaskLogRepository.findByStatusAndTaskDateBetweenOrderByTaskDateDesc(status, from, to)
                : medicationTaskLogRepository.findByTaskDateBetweenOrderByTaskDateDesc(from, to);
        return tasks.stream().map(this::toAdminResponse).toList();
    }

    @Override
    public List<BatchComplianceSummaryResponse> complianceSummary(LocalDate from, LocalDate to) {
        List<MedicationTaskLog> tasks = medicationTaskLogRepository.findByTaskDateBetweenOrderByTaskDateDesc(from, to);

        Map<Long, List<MedicationTaskLog>> byBatch = tasks.stream()
                .collect(Collectors.groupingBy(t -> t.getBatch().getId()));

        return byBatch.values().stream().map(batchTasks -> {
            Batch batch = batchTasks.get(0).getBatch();
            long dueCount = batchTasks.stream().filter(t -> t.getStatus() == MedicationTaskStatus.DUE).count();
            long completedCount = batchTasks.stream().filter(t -> t.getStatus() == MedicationTaskStatus.COMPLETED).count();
            long overdueCount = batchTasks.stream().filter(t -> t.getStatus() == MedicationTaskStatus.OVERDUE).count();
            long finalized = completedCount + overdueCount;
            double complianceRate = finalized == 0 ? 0.0 : (completedCount * 100.0) / finalized;

            return new BatchComplianceSummaryResponse(
                    batch.getId(), batch.getBatchName(),
                    batch.getFarmer().getId(), batch.getFarmer().getFullName(),
                    dueCount, completedCount, overdueCount, complianceRate);
        }).toList();
    }

    private AdminMedicationTaskResponse toAdminResponse(MedicationTaskLog task) {
        Batch batch = task.getBatch();
        MedicationTaskResponse taskResponse = new MedicationTaskResponse(
                task.getId(), batch.getId(), batch.getBatchName(),
                task.getBatchAlarm().getId(), task.getTaskDate(), task.getMedicineName(), task.getUnit(),
                task.getLiveBirdCountAtTrigger(), task.getCalculatedDose(), task.getInstructionNote(),
                task.getStatus(), task.getCompletedAt(), task.getSnoozedUntil(), task.getSnoozeCount(),
                Boolean.TRUE.equals(task.getDailyLogMissingToday()),
                task.getWaterVolumeAtTrigger());
        return new AdminMedicationTaskResponse(
                taskResponse, batch.getFarmer().getId(), batch.getFarmer().getFullName(), batch.getFarmer().getPhoneNumber());
    }
}
