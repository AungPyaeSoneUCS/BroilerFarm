package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Per-(batch, admin-configured medicine) bookkeeping row. Auto-provisioned
 * lazily the first time that medicine is actually due for the batch -- see
 * MedicationTaskServiceImpl.generateAndNotifyTasksForBatch(). A farmer never
 * creates this row directly.
 *
 * <p>isCompleted lets a farmer permanently retire a medicine for this batch
 * before its admin-configured day-range window ends. There is no financial
 * data on this entity: quantity/cost tracking against a medicine task was
 * removed along with BatchExpense's link to it.
 */
@Entity
@Table(name = "batch_alarms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class BatchAlarm {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    @ToString.Exclude
    private Batch batch;

    @Column(name = "medicine_name", nullable = false, length = 150)
    private String medicineName;

    @Column(name = "is_completed", nullable = false)
    @Builder.Default
    private Boolean isCompleted = false;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;
}
