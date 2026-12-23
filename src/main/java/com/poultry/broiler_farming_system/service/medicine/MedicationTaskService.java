package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationRequest;
import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.TodayTasksResponse;
import com.poultry.broiler_farming_system.entity.Batch;

public interface MedicationTaskService {

    /**
     * 07:00 job entry point. For every ACTIVE, started batch and every
     * admin-configured medicine, snapshots today's dose (admin formula x
     * current live birds) into a new MedicationTaskLog row (status=DUE) and
     * raises the in-app notification. Skipped if a task for that (alarm,
     * date) pair already exists, so this is safe to re-run/retry.
     */
    void generateAndNotifyMorningTasks();

    /**
     * Same generation logic as {@link #generateAndNotifyMorningTasks()}, but
     * scoped to a single batch. Called the instant a batch is started so a
     * mid-day start doesn't sit with an empty task list until the next 07:00
     * sweep.
     */
    void generateAndNotifyTasksForBatch(Batch batch);

    /** 00:00 job entry point. Anything still DUE flips to OVERDUE. */
    void sweepOverdueTasks();

    /**
     * Farmer-facing: today's task list for a batch, plus the batch's current
     * daily mortality count (from DailyLog, if one exists yet today) so the
     * evening form can prefill accurately.
     */
    TodayTasksResponse listTodayTasksForBatch(Long callerId, Long batchId);

    /**
     * Single combined submission from the 17:00 form: marks the given
     * taskIds COMPLETED and, in the same transaction, creates/updates
     * today's DailyLog with the farmer's mortality count.
     */
    EveningConfirmationResponse submitEveningConfirmation(Long callerId, EveningConfirmationRequest request);

    /**
     * Re-scales today's still-open doses to the batch's current live bird
     * count. Called from both mortality entry points (the evening
     * confirmation form and the daily-log page) so they cannot disagree.
     * COMPLETED tasks are left alone. Returns how many tasks were re-scaled.
     */
    int recalculateOpenTaskDoses(Batch batch);

    /**
     * Farmer-facing "Remind me later": pushes {@code snoozedUntil} forward by
     * {@code minutes} (clamped server-side to [5, 120]). Does not change task
     * status.
     */
    MedicationTaskResponse snoozeTask(Long callerId, Long taskId, int minutes);
}
