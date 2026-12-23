package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationRequest;
import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateResponse;
import com.poultry.broiler_farming_system.dto.medicine.TodayTasksResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BatchAlarm;
import com.poultry.broiler_farming_system.entity.DailyLog;
import com.poultry.broiler_farming_system.entity.EstimationMedicineConfig;
import com.poultry.broiler_farming_system.entity.MedicationTaskLog;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.MedicationTaskStatus;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchAlarmRepository;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.DailyLogRepository;
import com.poultry.broiler_farming_system.repository.EstimationMedicineConfigRepository;
import com.poultry.broiler_farming_system.repository.MedicationTaskLogRepository;
import com.poultry.broiler_farming_system.service.batch.BatchOwnershipGuard;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class MedicationTaskServiceImpl implements MedicationTaskService {

    private static final Logger log = LoggerFactory.getLogger(MedicationTaskServiceImpl.class);
    private static final int SNOOZE_MIN_MINUTES = 5;
    private static final int SNOOZE_MAX_MINUTES = 120;

    private final BatchRepository batchRepository;
    private final BatchAlarmRepository batchAlarmRepository;
    private final DailyLogRepository dailyLogRepository;
    private final MedicationTaskLogRepository medicationTaskLogRepository;
    private final EstimationMedicineConfigRepository estimationMedicineConfigRepository;
    private final MedicineEstimationService medicineEstimationService;
    private final NotificationService notificationService;
    private final BatchOwnershipGuard batchOwnershipGuard;

    // ------------------------------------------------------------------
    // 07:00 -- generate + notify
    // ------------------------------------------------------------------

    // Fully automatic, always in sync with the admin's medicine config: a
    // farmer never manually creates anything here. This loops over every
    // (active+started batch) x (admin-configured medicine) pair -- NOT over
    // pre-existing BatchAlarm rows -- so a medicine the admin adds today
    // starts applying to every batch tomorrow morning, with zero farmer
    // action. BatchAlarm is provisioned LAZILY, the first time a medicine is
    // actually due for that batch.
    @Override
    public void generateAndNotifyMorningTasks() {
        List<Batch> activeBatches = batchRepository.findByStatusAndIsStartedTrue(BatchStatus.ACTIVE);
        for (Batch batch : activeBatches) {
            generateAndNotifyTasksForBatch(batch);
        }
    }

    @Override
    public void generateAndNotifyTasksForBatch(Batch batch) {
        LocalDate today = LocalDate.now();
        List<EstimationMedicineConfig> allMedicines = estimationMedicineConfigRepository.findAllByOrderByMedicineNameAsc();

        for (EstimationMedicineConfig medicineConfig : allMedicines) {
            String medicineName = medicineConfig.getMedicineName();
            BatchAlarm existingAlarm = batchAlarmRepository
                    .findByBatchIdAndMedicineNameIgnoreCase(batch.getId(), medicineName)
                    .orElse(null);

            // A farmer's explicit retirement permanently retires this medicine
            // for this batch.
            if (existingAlarm != null && Boolean.TRUE.equals(existingAlarm.getIsCompleted())) continue;
            if (existingAlarm != null
                    && medicationTaskLogRepository.existsByBatchAlarmIdAndTaskDate(existingAlarm.getId(), today)) {
                continue;
            }

            try {
                Optional<MedicationTaskLog> maybeTask = snapshotDose(batch, medicineName, today);
                if (maybeTask.isEmpty()) {
                    // Not due today per the admin's start_day/end_day window --
                    // normal, not an error. Loop just moves on.
                    continue;
                }

                BatchAlarm alarm = existingAlarm != null ? existingAlarm : autoProvisionAlarm(batch, medicineName);

                MedicationTaskLog task = maybeTask.get();
                task.setBatchAlarm(alarm);
                task = medicationTaskLogRepository.save(task);
                task.setDueNotifiedAt(LocalDateTime.now());

                notificationService.notifyMedicineAlarmDue(task);

                log.info("Medication task generated -- batch {}: '{}' {} {} for {} live birds.",
                        batch.getId(), task.getMedicineName(), task.getCalculatedDose(), task.getUnit(),
                        task.getLiveBirdCountAtTrigger());
            } catch (RuntimeException ex) {
                // One batch/medicine pair's missing daily log or admin formula
                // must not stop the loop for every other pair.
                log.error("Could not generate medication task for batch {} medicine '{}': {}",
                        batch.getId(), medicineName, ex.getMessage());
            }
        }
    }

    // Only ever called the instant a medicine is confirmed due for a batch
    // that has no existing bookkeeping row for it.
    private BatchAlarm autoProvisionAlarm(Batch batch, String medicineName) {
        BatchAlarm alarm = new BatchAlarm();
        alarm.setBatch(batch);
        alarm.setMedicineName(medicineName);
        alarm.setIsCompleted(false);
        return batchAlarmRepository.save(alarm);
    }

    private Optional<MedicationTaskLog> snapshotDose(Batch batch, String medicineName, LocalDate today) {
        MedicineEstimateResponse estimate = medicineEstimationService.estimateForBatchAndMedicine(batch.getId(), medicineName);

        if (!isDueToday(batch, estimate, today)) {
            return Optional.empty();
        }

        return Optional.of(MedicationTaskLog.builder()
                .batch(batch)
                .taskDate(today)
                .medicineName(medicineName)
                .unit(estimate.unit())
                .liveBirdCountAtTrigger(estimate.remainingChickenCount())
                .calculatedDose(estimate.calculatedQuantity())
                .waterVolumeAtTrigger(estimate.calculatedWaterVolume())
                .instructionNote(estimate.instructionNote())
                .status(MedicationTaskStatus.DUE)
                .dailyLogMissingToday(estimate.dailyLogMissingToday())
                .build());
    }

    /**
     * A medicine is due every day inside its admin-configured
     * start_day..end_day window. batchAgeDays counts the batch's start_date
     * as day 1.
     */
    private boolean isDueToday(Batch batch, MedicineEstimateResponse estimate, LocalDate today) {
        if (batch.getStartDate() == null) return true;

        int batchAgeDays = (int) ChronoUnit.DAYS.between(batch.getStartDate(), today) + 1;

        Integer startDay = estimate.startDay();
        Integer endDay = estimate.endDay() != null ? estimate.endDay() : startDay;
        if (startDay != null && batchAgeDays < startDay) return false;
        if (endDay != null && batchAgeDays > endDay) return false;
        return true;
    }

    // ------------------------------------------------------------------
    // 00:00 -- overdue sweep
    // ------------------------------------------------------------------

    @Override
    public void sweepOverdueTasks() {
        LocalDate today = LocalDate.now();
        List<MedicationTaskLog> overdue = medicationTaskLogRepository
                .findByStatusAndTaskDateBefore(MedicationTaskStatus.DUE, today);

        for (MedicationTaskLog task : overdue) {
            task.setStatus(MedicationTaskStatus.OVERDUE);
        }
        log.info("Midnight sweep: {} task(s) flipped to OVERDUE.", overdue.size());
    }

    // ------------------------------------------------------------------
    // Farmer-facing reads
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public TodayTasksResponse listTodayTasksForBatch(Long callerId, Long batchId) {
        Batch batch = getOwnedBatch(callerId, batchId);
        List<MedicationTaskResponse> tasks = medicationTaskLogRepository
                .findByBatchIdAndTaskDate(batch.getId(), LocalDate.now())
                .stream().map(this::toResponse).toList();

        DailyLog todayLog = dailyLogRepository.findByBatchIdAndLogDate(batch.getId(), LocalDate.now()).orElse(null);
        Integer dailyMortalityCount = todayLog != null ? todayLog.getDailyMortalityCount() : null;
        Integer currentLiveBirdCount = todayLog != null ? todayLog.getTotalRemainingChickenCount() : null;

        return new TodayTasksResponse(tasks, dailyMortalityCount, currentLiveBirdCount);
    }

    // ------------------------------------------------------------------
    // 17:00 -- combined form submission
    // ------------------------------------------------------------------

    @Override
    public EveningConfirmationResponse submitEveningConfirmation(Long callerId, EveningConfirmationRequest request) {
        if (request.batchId() == null) throw new IllegalArgumentException("batchId is required.");
        if (request.dailyMortalityCount() == null || request.dailyMortalityCount() < 0) {
            throw new IllegalArgumentException("dailyMortalityCount is required and cannot be negative.");
        }
        Batch batch = getOwnedBatch(callerId, request.batchId());
        LocalDate today = LocalDate.now();

        // --- Current Live Birds = previous recorded count - today's mortality ---
        DailyLog previousLog = dailyLogRepository.findTopByBatchIdOrderByLogDateDesc(batch.getId()).orElse(null);
        Integer previousCount = previousLog != null
                ? previousLog.getTotalRemainingChickenCount() : batch.getInitialChickenCount();
        if (previousCount == null) {
            throw new IllegalArgumentException(
                    "Batch " + batch.getId() + " has no baseline bird count to subtract mortality from.");
        }
        if (request.dailyMortalityCount() > previousCount) {
            throw new IllegalArgumentException("dailyMortalityCount cannot exceed the current live bird count of " + previousCount + ".");
        }
        int newLiveCount = previousCount - request.dailyMortalityCount();

        DailyLog dailyLog = dailyLogRepository.findByBatchIdAndLogDate(batch.getId(), today)
                .orElseGet(() -> DailyLog.builder().batch(batch).logDate(today).build());
        dailyLog.setDailyMortalityCount(request.dailyMortalityCount());
        dailyLog.setTotalRemainingChickenCount(newLiveCount);
        dailyLog = dailyLogRepository.save(dailyLog);

        // The flock just got smaller, so every dose still waiting to be given
        // today is now too large. Re-scale BEFORE completing anything.
        recalculateOpenTaskDoses(batch);

        List<Long> taskIds = request.taskIds() != null ? request.taskIds() : List.of();
        DailyLog finalDailyLog = dailyLog;
        List<MedicationTaskResponse> completed = taskIds.stream()
                .map(taskId -> completeOneTask(batch, taskId, finalDailyLog))
                .toList();

        return new EveningConfirmationResponse(
                batch.getId(), today, dailyLog.getId(),
                request.dailyMortalityCount(), newLiveCount, completed);
    }

    @Override
    public int recalculateOpenTaskDoses(Batch batch) {
        LocalDate today = LocalDate.now();
        int rescaled = 0;

        for (MedicationTaskLog task : medicationTaskLogRepository.findByBatchIdAndTaskDate(batch.getId(), today)) {
            if (task.getStatus() == MedicationTaskStatus.COMPLETED) continue;

            try {
                MedicineEstimateResponse fresh = medicineEstimationService
                        .estimateForBatchAndMedicine(batch.getId(), task.getMedicineName());

                task.setCalculatedDose(fresh.calculatedQuantity());
                task.setUnit(fresh.unit());
                task.setLiveBirdCountAtTrigger(fresh.remainingChickenCount());
                task.setDailyLogMissingToday(fresh.dailyLogMissingToday());
                rescaled++;
            } catch (RuntimeException ex) {
                log.error("Could not re-scale dose for task {} ('{}'): {}",
                        task.getId(), task.getMedicineName(), ex.getMessage());
            }
        }

        if (rescaled > 0) {
            log.info("Re-scaled {} open medication task(s) for batch {} to the current live bird count.",
                    rescaled, batch.getId());
        }
        return rescaled;
    }

    private MedicationTaskResponse completeOneTask(Batch batch, Long taskId, DailyLog dailyLog) {
        MedicationTaskLog task = medicationTaskLogRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Medication task " + taskId + " was not found."));
        if (!Objects.equals(task.getBatch().getId(), batch.getId())) {
            throw new UnauthorizedActionException("Task " + taskId + " does not belong to batch " + batch.getId() + ".");
        }
        if (task.getStatus() != MedicationTaskStatus.COMPLETED) {
            task.setStatus(MedicationTaskStatus.COMPLETED);
            task.setCompletedAt(LocalDateTime.now());
            task.setDailyLog(dailyLog);
        }
        return toResponse(task);
    }

    // ------------------------------------------------------------------
    // Farmer-facing: snooze
    // ------------------------------------------------------------------

    @Override
    public MedicationTaskResponse snoozeTask(Long callerId, Long taskId, int minutes) {
        int clamped = Math.max(SNOOZE_MIN_MINUTES, Math.min(SNOOZE_MAX_MINUTES, minutes));
        MedicationTaskLog task = medicationTaskLogRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Medication task " + taskId + " was not found."));
        batchOwnershipGuard.requireOwnership(callerId, task.getBatch());
        if (task.getStatus() == MedicationTaskStatus.COMPLETED) {
            throw new InvalidBatchStateException("Task " + taskId + " is already completed; nothing to snooze.");
        }
        task.setSnoozedUntil(LocalDateTime.now().plusMinutes(clamped));
        task.setSnoozeCount(task.getSnoozeCount() + 1);
        return toResponse(task);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private Batch getOwnedBatch(Long callerId, Long batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));
        batchOwnershipGuard.requireOwnership(callerId, batch);
        return batch;
    }

    private MedicationTaskResponse toResponse(MedicationTaskLog task) {
        return new MedicationTaskResponse(
                task.getId(), task.getBatch().getId(), task.getBatch().getBatchName(),
                task.getBatchAlarm().getId(), task.getTaskDate(), task.getMedicineName(), task.getUnit(),
                task.getLiveBirdCountAtTrigger(), task.getCalculatedDose(), task.getInstructionNote(),
                task.getStatus(), task.getCompletedAt(), task.getSnoozedUntil(), task.getSnoozeCount(),
                Boolean.TRUE.equals(task.getDailyLogMissingToday()),
                task.getWaterVolumeAtTrigger());
    }
}
