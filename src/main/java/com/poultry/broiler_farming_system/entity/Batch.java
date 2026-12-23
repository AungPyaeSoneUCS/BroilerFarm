// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/entity/Batch.java
//
// CHANGE (P0 -- license audit trail):
//   Added the `license` snapshot association. license_management.sql step 3
//   already creates batches.license_id; nothing mapped it, so the column was
//   always NULL and the audit question "was this flock legally placed?" was
//   unanswerable.
//
//   Written ONCE at batch creation and never updated. Deliberately NOT read by
//   any sell gate -- see LicenseGuard's javadoc for why the sell path must not
//   consult a licence at all.
// ============================================================================
package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "batches",
        // P1 -- the real guard against the startNextBatch race.
        //
        // Two double-clicked "start next batch" requests both used to read
        // max(batch_number) == 2 and both insert a batch 3, after which
        // latestBatch() is nondeterministic and the farm can run two
        // overlapping cycles in one shed. The pessimistic lock in
        // FarmServiceImpl.startNextBatch serialises them; THIS is what makes
        // the invariant impossible to violate even if a future caller forgets
        // the lock.
        uniqueConstraints = @UniqueConstraint(
                name = "uk_batches_farm_number",
                columnNames = {"farm_id", "batch_number"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Batch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @ToString.Exclude
    private User farmer;

    // The farm this batch runs on. Nullable only for legacy rows created
    // before farms existed; every batch created through FarmService has one.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "farm_id")
    @ToString.Exclude
    private Farm farm;

    /**
     * Which licence this run was PLACED under -- a snapshot, written once at
     * creation and never updated.
     *
     * <p>This is what makes the sell-after-expiry exception auditable. It
     * answers "was this flock legally placed?" with the licence in force at
     * placement time, rather than with today's licence state, which is a
     * different question and the wrong one.
     *
     * <p>No sell gate reads this column, on purpose. Consulting it in
     * BatchAvailabilityService or any marketplace route would reinstate exactly
     * the block the exception rule forbids, arrived at by an indirect path.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "license_id", updatable = false)
    @ToString.Exclude
    private License license;

    // 1-based sequential run number within the owning farm (1, 2, 3...).
    // Assigned at creation by FarmService as max(existing) + 1.
    @Column(name = "batch_number")
    private Integer batchNumber;

    // Denormalized from the farm's name at creation so the premium page and
    // payment history keep rendering a human label without a farm join.
    @Column(name = "batch_name", length = 150)
    private String batchName;

    @Column(name = "initial_chicken_count")
    private Integer initialChickenCount;

    @Column(name = "cycle_duration_days")
    private Integer cycleDurationDays;

    @Column(name = "is_started", nullable = false)
    @Builder.Default
    private Boolean isStarted = false;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "admin_approved_at")
    private LocalDateTime adminApprovedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private BatchStatus status = BatchStatus.ACTIVE;

    // Set once the farmer closes out the batch-cost page ("စာရင်းချုပ်ရန်").
    // From that point on, every price/expense/manure/offline-sale write on
    // this batch is refused (see BatchProfitServiceImpl, GeneralExpenseServiceImpl,
    // BatchEstimationPriceServiceImpl) so the profit figure it revealed can
    // never drift after the farmer has read it as final.
    @Column(name = "cost_finalized", nullable = false)
    @Builder.Default
    private boolean costFinalized = false;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @Builder.Default
    private List<DailyLog> dailyLogs = new ArrayList<>();

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @Builder.Default
    private List<BatchAlarm> alarms = new ArrayList<>();

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @Builder.Default
    private List<BatchExpense> expenses = new ArrayList<>();

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @Builder.Default
    private List<PaymentTransaction> paymentTransactions = new ArrayList<>();

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @Builder.Default
    private List<InventoryItem> inventoryItems = new ArrayList<>();
}
