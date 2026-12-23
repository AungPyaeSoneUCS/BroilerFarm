package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationRequest;
import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.TodayTasksResponse;
import com.poultry.broiler_farming_system.entity.Batch;

public interface MedicationTaskService {

    /**
     * 07:00 job entry point. For every ACTIVE, started batch with at least
     * one un-completed BatchAlarm, snapshots today's dose (admin formula x
     * current live birds) into a new MedicationTaskLog row (status=DUE) and
     * sends the morning push. Skipped if a task for that (alarm, date)
     * pair already exists, so this is safe to re-run/retry.
     */
    void generateAndNotifyMorningTasks();

    /**
     * Same generation logic as {@link #generateAndNotifyMorningTasks()}, but
     * scoped to a single batch. Called the instant a batch is started so a
     * mid-day start doesn't sit with empty task/alarm pages until the next
     * 07:00 sweep -- any medicine already due on the batch's current age day
     * (e.g. a day 1-5 medicine on the day the batch starts) gets its task,
     * alarm and "due" notification right away. Idempotent per (alarm, date),
     * exactly like the morning sweep, so the 07:00 run the next day is a
     * harmless no-op for whatever this already generated today.
     */
    void generateAndNotifyTasksForBatch(Batch batch);

    /**
     * 17:00 job entry point. Sends the evening reminder push (opens the
     * combined form) to every batch that still has a DUE task for today.
     */
    void sendEveningReminders();

    /**
     * 00:00 job entry point. Anything still DUE as of midnight -- for
     * today or any earlier date the sweep missed -- flips to OVERDUE.
     */
    void sweepOverdueTasks();

    /**
     * Farmer-facing: today's task list for a batch, for rendering either
     * alert, PLUS the batch's current daily mortality count (from
     * DailyLog, if one exists yet today) so the evening form can prefill
     * accurately across sessions/devices, not just within one browser tab.
     */
    TodayTasksResponse listTodayTasksForBatch(Long callerId, Long batchId);

    /**
     * Single combined submission from the 17:00 form: marks the given
     * taskIds COMPLETED and, in the same transaction, creates/updates
     * today's DailyLog with the farmer's mortality count (live bird count
     * is derived, not asked for -- see MedicationTaskServiceImpl).
     */
    EveningConfirmationResponse submitEveningConfirmation(Long callerId, EveningConfirmationRequest request);

    /**
     * Re-scales today's still-open doses to the batch's current live bird
     * count -- ကျန်ရှိ ကြက်ကောင်ရေအလိုက် ဆေးပမာဏ ပြန်တွက်ခြင်း.
     *
     * <p>A task's dose is snapshotted at 07:00 from the live bird count known
     * at that moment. When the farmer then records the day's mortality, that
     * count drops, and any medicine still waiting to be given should be given
     * at the smaller dose -- otherwise the flock is over-dosed by exactly the
     * birds it just lost.
     *
     * <p>COMPLETED tasks are deliberately left alone: a dose already
     * administered cannot be un-given, and rewriting it would misrepresent
     * what the farmer actually did.
     *
     * <p>Called from both mortality entry points (the evening confirmation
     * form and the daily-log page) so they cannot disagree. Returns how many
     * tasks were re-scaled, for logging.
     */
    int recalculateOpenTaskDoses(Batch batch);

    /**
     * Farmer-facing "Remind me later": pushes {@code snoozedUntil} forward by
     * {@code minutes} (clamped server-side to [5, 120]). Ownership-checked
     * via the task's batch. Does not change task status -- see
     * MedicationTaskLog.snoozedUntil for why.
     */
    MedicationTaskResponse snoozeTask(Long callerId, Long taskId, int minutes);
}
