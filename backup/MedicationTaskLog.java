package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.MedicationTaskStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * The daily "instance" of a medicine task. BatchAlarm remains the single
 * source of truth for WHAT to give (medicineName, the admin dosage formula
 * behind it). WHEN it's due is decided by the admin's per-medicine
 * start_day/end_day window (see
 * MedicationTaskServiceImpl.isDueToday()) at the fixed 07:00 daily sweep --
 * NOT by BatchAlarm.cronExpression. That field (and its Quartz job,
 * MedicineAlarmJob) is legacy/informational only now; it no longer drives
 * any farmer-facing notification, precisely to avoid double-firing against
 * this table's own 07:00/17:00/00:00 schedule. This table tracks WHETHER
 * today's dose was given, and snapshots the dose/live-bird-count that were
 * true at 07:00 so the number shown to the farmer at 17:00 and stored for
 * audit never silently drifts if more mortality gets logged in between.
 *
 * Nothing here ever recomputes the admin's per-bird dosage formula --
 * see MedicationTaskServiceImpl.snapshotDose(), which only multiplies the
 * existing formula by the current live bird count.
 */
@Entity
@Table(name = "medication_task_logs", uniqueConstraints = {
        @UniqueConstraint(name = "uk_medication_task_alarm_date", columnNames = {"batch_alarm_id", "task_date"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class MedicationTaskLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    // Read-only link back to the admin/farmer-defined schedule + formula.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_alarm_id", nullable = false)
    @ToString.Exclude
    private BatchAlarm batchAlarm;

    // Denormalized for fast "today's tasks for this batch" queries without
    // a join through batch_alarms.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    @ToString.Exclude
    private Batch batch;

    @Column(name = "task_date", nullable = false)
    private LocalDate taskDate;

    // Snapshotted, not re-read, from batchAlarm.medicineName at 07:00 --
    // stays correct even if the admin edits the formula mid-day.
    @Column(name = "medicine_name", nullable = false, length = 150)
    private String medicineName;

    @Column(name = "unit", length = 30)
    private String unit;

    @Column(name = "live_bird_count_at_trigger", nullable = false)
    private Integer liveBirdCountAtTrigger;

    @Column(name = "calculated_dose", nullable = false, precision = 12, scale = 2)
    private BigDecimal calculatedDose;

    // Litres of water this dose is diluted into, snapshotted at 07:00 with the
    // same live bird count as calculatedDose so the two always describe one
    // consistent mix. NULLABLE, and not merely for ddl-auto's sake: null means
    // the admin configured no water volume for this range, which must stay
    // distinguishable from "zero litres" -- the farmer-facing line drops the
    // dilution clause entirely rather than telling anyone to use no water.
    @Column(name = "water_volume_at_trigger", precision = 12, scale = 2)
    private BigDecimal waterVolumeAtTrigger;

    // Snapshotted from MedicineEstimateResponse.dailyLogMissingToday() at
    // 07:00 -- true when liveBirdCountAtTrigger did NOT come from a daily
    // log dated today (Day 1 before the evening submission, falling back to
    // the batch's initialChickenCount, or any later day the farmer forgot
    // to log, falling back to the most recent log on file). Nullable/no
    // NOT NULL constraint deliberately -- this column is added to an
    // existing table via ddl-auto=update, so a hard NOT NULL would fail on
    // any pre-existing rows; read with Boolean.TRUE.equals(...), same
    // pattern as BatchAlarm.isCompleted elsewhere in this codebase.
    @Column(name = "daily_log_missing_today")
    @Builder.Default
    private Boolean dailyLogMissingToday = false;

    // Snapshotted from medicine.<NORM>.note at 07:00, same rationale as
    // medicineName/unit/calculatedDose above -- the mixing/instruction text
    // shown to the farmer for THIS task never silently changes if the admin
    // edits the note later in the day. Nullable: most medicines won't have
    // a note at all.
    @Lob
    @Column(name = "instruction_note", columnDefinition = "TEXT")
    private String instructionNote;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private MedicationTaskStatus status = MedicationTaskStatus.DUE;

    @Column(name = "due_notified_at")
    private LocalDateTime dueNotifiedAt;

    @Column(name = "evening_notified_at")
    private LocalDateTime eveningNotifiedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    // "Remind me later" -- set by the farmer, never by the cron jobs. Does
    // NOT change `status`: a snoozed task stays DUE/OVERDUE so the 00:00
    // sweep and evening-confirmation flow behave exactly as before: this
    // only suppresses/reschedules the local re-alert on the client.
    @Column(name = "snoozed_until")
    private LocalDateTime snoozedUntil;

    @Column(name = "snooze_count", nullable = false)
    @Builder.Default
    private Integer snoozeCount = 0;

    // Set only once the evening form is submitted; links to whichever
    // DailyLog row that same submission created/updated for the day.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "daily_log_id")
    @ToString.Exclude
    private DailyLog dailyLog;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
