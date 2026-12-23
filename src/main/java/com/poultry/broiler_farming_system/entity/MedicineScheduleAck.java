package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One per (batch, day): whether the farmer tapped "Done" on the Medicine
 * Schedule page's Section A for that day. Separate from MedicationTaskLog's
 * own per-task COMPLETED status -- this is a lightweight daily acknowledgment
 * that drives the schedule page's own bell/"done" state, not the admin
 * compliance dashboard (which reads MedicationTaskLog directly).
 */
@Entity
@Table(name = "medicine_schedule_acks", uniqueConstraints = {
        @UniqueConstraint(name = "uk_medicine_schedule_ack_batch_date", columnNames = {"batch_id", "ack_date"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class MedicineScheduleAck {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    @ToString.Exclude
    private Batch batch;

    @Column(name = "ack_date", nullable = false)
    private LocalDate ackDate;

    @Column(name = "is_done", nullable = false)
    @Builder.Default
    private Boolean isDone = false;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;
}
