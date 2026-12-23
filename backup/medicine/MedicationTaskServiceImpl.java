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
import com.poultry.broiler_farming_system.service.notification.PushNotificationService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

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
    private final MedicineEstimationService medicineEstimationService; // existing service, one new internal method added
    private final NotificationService notificationService;             // existing in-app notification rows
    private final PushNotificationService pushNotificationService;      // new: real push + sound
    private final BatchOwnershipGuard batchOwnershipGuard;

    // ------------------------------------------------------------------
    // 07:00 -- generate + morning push
    // ------------------------------------------------------------------

    // Fully automatic, always in sync with the admin's medicine config: a
    // farmer never manually creates anything here. This loops over every
    // (active+started batch) x (admin-configured medicine) pair -- NOT
    // over pre-existing BatchAlarm rows -- so a medicine the admin adds
    // today starts applying to every batch tomorrow morning, with zero
    // farmer action, and a batch a farmer starts today automatically picks
    // up the FULL current medicine catalog. BatchAlarm still exists as a
    // per-(batch,medicine) bookkeeping row (it carries isCompleted / the
    // "Mark as Done" inventory+expense trail, which genuinely does need a
    // farmer's real-world confirmation and can't be automated), but it's
    // now provisioned LAZILY, the first time a medicine is actually due
    // for that batch -- see autoProvisionAlarm() below -- instead of being
    // a prerequisite the farmer had to set up before any of this could run.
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

            // A farmer's explicit "Mark as Done" permanently retires this
            // medicine for this batch -- same semantics as before, just
            // now checked against a lazily-provisioned row instead of a
            // farmer-created one.
            if (existingAlarm != null && Boolean.TRUE.equals(existingAlarm.getIsCompleted())) continue;
            if (existingAlarm != null
                    && medicationTaskLogRepository.existsByBatchAlarmIdAndTaskDate(existingAlarm.getId(), today)) {
                continue;
            }

            try {
                Optional<MedicationTaskLog> maybeTask = snapshotDose(batch, medicineName, today);
                if (maybeTask.isEmpty()) {
                    // Not due today per the admin's start_day/end_day
                    // window -- the batch hasn't reached start_day yet, or has
                    // passed end_day. This is normal, not an error: no task, no
                    // alarm provisioned, no notification, loop just moves on.
                    continue;
                }

                // Due today and no bookkeeping row exists yet for this
                // (batch, medicine) pair -- this is the ONE moment a
                // BatchAlarm ever gets created, and it happens
                // automatically, not via any farmer action.
                BatchAlarm alarm = existingAlarm != null ? existingAlarm : autoProvisionAlarm(batch, medicineName);

                MedicationTaskLog task = maybeTask.get();
                task.setBatchAlarm(alarm);
                task = medicationTaskLogRepository.save(task);
                task.setDueNotifiedAt(LocalDateTime.now());

                // The whole task goes to both channels, so the in-app bell
                // entry carries the same dose the push does -- the dose this
                // snapshot already scaled by the batch's current live bird
                // count (initial less recorded mortality), plus the note.
                notificationService.notifyMedicineAlarmDue(task);
                pushNotificationService.sendMedicationDuePush(batch.getFarmer(), task); // reads task.getInstructionNote() itself

                log.info("Medication task generated -- batch {}: '{}' {} {} for {} live birds.",
                        batch.getId(), task.getMedicineName(), task.getCalculatedDose(), task.getUnit(),
                        task.getLiveBirdCountAtTrigger());
            } catch (RuntimeException ex) {
                // One batch/medicine pair's missing daily log or admin
                // formula must not stop the loop for every other
                // (batch, medicine) pair -- whether this is the 07:00 sweep
                // across every farmer or a single batch's start-time run.
                log.error("Could not generate medication task for batch {} medicine '{}': {}",
                        batch.getId(), medicineName, ex.getMessage());
            }
        }
    }

    // Only ever called the instant a medicine is confirmed due for a batch
    // that has no existing bookkeeping row for it -- see the call site
    // above. Deliberately skips Quartz scheduling entirely: cronExpression/
    // MedicineAlarmJob no longer drive any real notification (see that
    // job's own javadoc), so there is nothing for an auto-provisioned row
    // to usefully register with. cronExpression is kept non-blank purely
    // because the column is NOT NULL.
    private BatchAlarm autoProvisionAlarm(Batch batch, String medicineName) {
        BatchAlarm alarm = new BatchAlarm();
        alarm.setBatch(batch);
        alarm.setMedicineName(medicineName);
        alarm.setCronExpression("0 0 8 * * ?");
        alarm.setIsCompleted(false);
        return batchAlarmRepository.save(alarm);
    }

    private Optional<MedicationTaskLog> snapshotDose(Batch batch, String medicineName, LocalDate today) {
        // Reuses the ALREADY admin-defined dosage formula and the farmer's
        // most recent live bird count -- see
        // MedicineEstimationService.estimateForBatchAndMedicine(), which is
        // the same calculation buildEstimate() already does for on-demand
        // estimates, just without an auth/ownership check since this is a
        // system-initiated call, not a user request. The estimate also
        // carries the admin's start_day/end_day window and
        // mixing note -- see resolveFormula() there.
        MedicineEstimateResponse estimate = medicineEstimationService.estimateForBatchAndMedicine(batch.getId(), medicineName);

        if (!isDueToday(batch, estimate, today)) {
            return Optional.empty();
        }

        // batchAlarm intentionally NOT set here -- the caller sets it once
        // it knows whether to reuse an existing row or lazily provision a
        // new one (see generateAndNotifyMorningTasks() above).
        return Optional.of(MedicationTaskLog.builder()
                .batch(batch)
                .taskDate(today)
                .medicineName(medicineName)
                .unit(estimate.unit())
                .liveBirdCountAtTrigger(estimate.remainingChickenCount())
                .calculatedDose(estimate.calculatedQuantity())
                // Frozen with the dose, from the same live bird count, so the
                // medicine and its water can never describe two different
                // flock sizes on the farmer's screen.
                .waterVolumeAtTrigger(estimate.calculatedWaterVolume())
                .instructionNote(estimate.instructionNote())
                .status(MedicationTaskStatus.DUE)
                .dailyLogMissingToday(estimate.dailyLogMissingToday())
                .build());
    }

    /**
     * A medicine is due every day inside its admin-configured
     * start_day..end_day window. batchAgeDays counts the batch's start_date
     * as day 1 (not day 0), matching how farmers actually talk about "day 3
     * of the flock".
     *
     *   - startDay/endDay null -> no restriction on that end of the window.
     *   - batch.startDate null -> can't compute age at all; fail OPEN (fire)
     *     rather than silently going quiet on a batch missing that field.
     *
     * The "ဆေးပေးမည့် ရက်များ (Custom Days)" opt-out that used to sit ahead of
     * this window -- an explicit list of batch-age days a medicine fired on
     * INSTEAD of the window -- has been removed along with its admin field.
     * A range configured with custom days before the removal now simply fires
     * every day of its window.
     */
    private boolean isDueToday(Batch batch, MedicineEstimateResponse estimate, LocalDate today) {
        if (batch.getStartDate() == null) return true;

        int batchAgeDays = (int) ChronoUnit.DAYS.between(batch.getStartDate(), today) + 1;

        Integer startDay = estimate.startDay();
        // endDay == null means "startDay only" (a single day), not
        // open-ended -- same semantics as
        // MedicineEstimationServiceImpl.selectRange(), which is what
        // actually chose this range in the first place.
        Integer endDay = estimate.endDay() != null ? estimate.endDay() : startDay;
        if (startDay != null && batchAgeDays < startDay) return false;
        if (endDay != null && batchAgeDays > endDay) return false;
        return true;
    }

    // ------------------------------------------------------------------
    // 17:00 -- evening reminder push
    // ------------------------------------------------------------------

    @Override
    public void sendEveningReminders() {
        LocalDate today = LocalDate.now();
        List<MedicationTaskLog> stillDue =
                medicationTaskLogRepository.findByTaskDateAndStatus(today, MedicationTaskStatus.DUE);

        // Group by batch, NOT by task -- a batch with 3 medicines still due
        // gets ONE consolidated push, not 3 pushes racing to overwrite each
        // other under the same per-batch notification tag. See
        // PushNotificationServiceImpl.sendEveningReminderPush() for the
        // full explanation of the bug this fixes.
        Map<Long, List<MedicationTaskLog>> dueByBatch = stillDue.stream()
                .collect(Collectors.groupingBy(t -> t.getBatch().getId()));

        for (List<MedicationTaskLog> batchTasks : dueByBatch.values()) {
            LocalDateTime now = LocalDateTime.now();
            batchTasks.forEach(t -> t.setEveningNotifiedAt(now));

            Batch batch = batchTasks.get(0).getBatch();
            pushNotificationService.sendEveningReminderPush(batch.getFarmer(), batch, batchTasks);
        }
        log.info("Evening reminder push sent for {} still-due task(s) across {} batch(es) on {}.",
                stillDue.size(), dueByBatch.size(), today);
    }

    // ------------------------------------------------------------------
    // 00:00 -- overdue sweep
    // ------------------------------------------------------------------

    @Override
    public void sweepOverdueTasks() {
        LocalDate today = LocalDate.now();
        // today's own DUE rows plus any stragglers from earlier dates.
        List<MedicationTaskLog> overdue = medicationTaskLogRepository
                .findByStatusAndTaskDateBefore(MedicationTaskStatus.DUE, today);

        for (MedicationTaskLog task : overdue) {
            task.setStatus(MedicationTaskStatus.OVERDUE);
            // reuse existing bell-entry copy; swap for a dedicated OVERDUE
            // type if you add one to NotificationType. Dose and note come
            // straight off the task's own snapshot -- the overdue reminder
            // repeats the same figure the farmer was originally given, rather
            // than a freshly recomputed one that would no longer match the
            // task screen.
            notificationService.notifyMedicineAlarmDue(task);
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

        // Cross-session/cross-device mortality prefill: read whatever
        // today's DailyLog already has, if one exists yet. Null (not 0)
        // when nothing's been recorded today -- the frontend distinguishes
        // "no log yet" from "confirmed 0 deaths" and only falls back to
        // its own 0 default in the former case.
        DailyLog todayLog = dailyLogRepository.findByBatchIdAndLogDate(batch.getId(), LocalDate.now()).orElse(null);
        Integer dailyMortalityCount = todayLog != null ? todayLog.getDailyMortalityCount() : null;
        Integer currentLiveBirdCount = todayLog != null ? todayLog.getTotalRemainingChickenCount() : null;

        return new TodayTasksResponse(tasks, dailyMortalityCount, currentLiveBirdCount);
    }

    // NOTE -- DO NOT reintroduce a water-volume backfill here.
    //
    // An earlier attempt filled in medication_task_logs.water_volume_at_trigger
    // from this method whenever it was still null, so that a water volume added
    // by the admin mid-day showed up without waiting for the next 07:00 sweep.
    // It was wrong on three counts and it stalled the farmer's schedule page:
    //
    //  1. This method is readOnly, and it is reached from
    //     MedicineScheduleServiceImpl, whose whole class is readOnly too. A
    //     repository save() there does not throw -- Hibernate simply never
    //     flushes it -- so the write silently did nothing while still paying
    //     for all the work below.
    //  2. MedicineEstimationService.estimateForBatchAndMedicine is
    //     REQUIRES_NEW, so every backfill attempt suspends the caller's
    //     transaction and opens a SECOND database connection while the first
    //     is still held. Two connections per thread against a default
    //     ten-connection pool is how a page stops responding rather than
    //     failing.
    //  3. Worst of all, this method is not only called by getToday(). It is
    //     also called by MedicineScheduleServiceImpl.isPending() once PER FARM
    //     while building the farm cards -- so a farmer with several farms
    //     multiplied that cost across all of them on a single page load.
    //
    // If the mid-day refresh is wanted, it belongs in an explicit write path
    // (an admin-triggered re-snapshot, or the existing StartupCatchUpRunner),
    // never in a read this hot. Until then a null water volume simply omits the
    // dilution clause for today and resolves itself at the next 07:00 sweep.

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
        // Same monotonic-decrease rule DailyLogServiceImpl.create() already
        // enforces; reused here rather than re-derived so both entry points
        // agree on what "live birds" means.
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
        // today is now too large. Re-scale BEFORE completing anything, so a
        // task the farmer is confirming in this same submission is recorded
        // at the corrected amount rather than the morning's.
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
            // Already given -- see the interface javadoc. Re-scaling it would
            // rewrite history, not correct a pending instruction.
            if (task.getStatus() == MedicationTaskStatus.COMPLETED) continue;

            try {
                // Re-runs the SAME calculation the 07:00 snapshot used. It
                // reads the batch's latest daily log, which the caller has
                // just written, so the dose lands on the new live count
                // without this method having to know the formula at all.
                MedicineEstimateResponse fresh = medicineEstimationService
                        .estimateForBatchAndMedicine(batch.getId(), task.getMedicineName());

                task.setCalculatedDose(fresh.calculatedQuantity());
                task.setUnit(fresh.unit());
                task.setLiveBirdCountAtTrigger(fresh.remainingChickenCount());
                task.setDailyLogMissingToday(fresh.dailyLogMissingToday());
                rescaled++;
            } catch (RuntimeException ex) {
                // One medicine whose admin formula has since been removed or
                // no longer covers this age must not block the mortality
                // record itself -- that is the farmer's data, and it is
                // already written by the time we get here.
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
        // Idempotent: resubmitting the same form (e.g. flaky connection retry) doesn't error.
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
