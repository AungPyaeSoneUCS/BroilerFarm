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
 * source of truth for WHAT to give (medicineName). WHEN it's due is decided
 * by the admin's per-medicine start_day/end_day window (see
 * MedicationTaskServiceImpl.isDueToday()) at the fixed 07:00 daily sweep.
 * This table tracks WHETHER today's dose was given, and snapshots the
 * dose/live-bird-count that were true at 07:00 so the number shown to the
 * farmer at 17:00 and stored for audit never silently drifts if more
 * mortality gets logged in between.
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
    // same live bird count as calculatedDose. Nullable: null means the admin
    // configured no water volume for this range, distinguishable from "zero litres".
    @Column(name = "water_volume_at_trigger", precision = 12, scale = 2)
    private BigDecimal waterVolumeAtTrigger;

    // True when liveBirdCountAtTrigger did NOT come from a daily log dated
    // today (Day 1 before the evening submission, falling back to the
    // batch's initialChickenCount, or any later day the farmer forgot to
    // log, falling back to the most recent log on file).
    @Column(name = "daily_log_missing_today")
    @Builder.Default
    private Boolean dailyLogMissingToday = false;

    // Snapshotted from the admin's configured note at 07:00, same rationale
    // as medicineName/unit/calculatedDose above.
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
    // NOT change `status`: a snoozed task stays DUE/OVERDUE.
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
