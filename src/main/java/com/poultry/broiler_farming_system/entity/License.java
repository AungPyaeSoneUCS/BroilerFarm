package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A မွေးမြူရေး လိုင်စင် held by a farmer.
 *
 * <p>Farmer (1) -> License (Many) -> Farm (Many). A farmer may hold a Yangon
 * licence for 2,000 birds and a Bago licence for 1,500 simultaneously; these
 * are independent documents with their own expiry dates and their own capacity
 * ceilings, not one quota split by region. Capacity is therefore checked per
 * licence, never across a farmer's total.
 *
 * <h2>Mutability</h2>
 *
 * <p>Only three things change on a saved row after verification:
 * {@code expiryDate} (approved renewal), {@code capacity} (approved capacity
 * change) and {@code status}. Every one of those writes must also append a
 * {@link LicenseHistory} row -- LicenseServiceImpl is the only class permitted
 * to touch them, precisely so that pairing cannot be forgotten.
 *
 * <p>{@code capacity} in particular must never be edited as a side effect of a
 * renewal. That is the business rule; see LicenseRenewalRequest for how the
 * schema enforces it rather than relying on discipline.
 *
 * <p><strong>Before verification the rule is different, and deliberately so.</strong>
 * While the row is PENDING_VERIFICATION, or after it has been REJECTED, the
 * farmer may rewrite region/address/capacity/dates in place -- see
 * LicenseServiceImpl#updateDraft and #resubmit. That is safe in exactly those
 * two states and nowhere else: no farm can be registered against a licence that
 * is not ACTIVE, so there is no downstream commitment for the edit to
 * invalidate. Both paths still append a history row, so the revisions are
 * visible to the admin who eventually reviews the licence.
 */
@Entity
@Table(name = "licenses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class License {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @ToString.Exclude
    private User farmer;

    /** As printed on the document. Unique across the system. */
    @Column(name = "license_no", nullable = false, length = 80, unique = true)
    private String licenseNo;

    /** Region/State the licence was issued for (တိုင်းဒေသကြီး / ပြည်နယ်). */
    @Column(nullable = false, length = 100)
    private String region;

    /**
     * Detailed address within the region (ကျေးရွာ / ရပ်ကွက်၊ မြို့နယ်, လမ်း).
     *
     * <p>Descriptive only, and nullable. {@code region} is what the licence is
     * legally scoped to and what admin filtering and LocationSummaryService
     * group by; this field is for a human reading the row.
     *
     * <p>Deliberately absent from {@link LicenseHistory}, which snapshots the
     * fields an approval decision actually turns on (capacity, dates, status,
     * document). Correcting a misspelled village name is not an event any past
     * decision hinges on, and snapshotting it would pad every history row
     * without making anything more explicable.
     */
    @Column(length = 255)
    private String address;

    /**
     * Approved ceiling, in birds, for ALL farms under this licence combined.
     * Changed only through an approved capacity-change request.
     */
    @Column(nullable = false)
    private Integer capacity;

    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    /**
     * Inclusive: a licence expiring today is still usable today, because that
     * is how the farmer reads the date printed on the document.
     */
    @Column(name = "expiry_date", nullable = false)
    private LocalDate expiryDate;

    /** Scan/photo of the licence, stored via FileStorageService. */
    @Column(name = "document_url", length = 500)
    private String documentUrl;

    /**
     * Stored for admin filtering and indexed queries. NOT the source of truth
     * for ACTIVE vs EXPIRED -- LicenseGuard.effectiveStatus() recomputes that
     * from expiryDate, so a guard decision never depends on the nightly sweep
     * having run.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private LicenseStatus status = LicenseStatus.PENDING_VERIFICATION;

    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "verified_by")
    @ToString.Exclude
    private User verifiedBy;

    /**
     * Why an admin refused or withdrew this licence.
     *
     * <p>Written by BOTH reject() and revoke(), so anything displaying it must
     * label it by the current status rather than assuming "rejected". Cleared
     * on verification and on resubmission -- in both cases it would otherwise
     * describe a decision that no longer stands. It is never lost by that
     * clearing: the REJECTED/REVOKED history row carries it verbatim.
     */
    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    /**
     * Increments on every history-producing change. The matching
     * license_history row carries the same number, so "version 3" is
     * unambiguous between the two tables.
     */
    @Column(name = "version_no", nullable = false)
    @Builder.Default
    private Integer versionNo = 1;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * No cascade = REMOVE anywhere on this entity. A licence with farms under
     * it must not be deletable: the farms, their batches and their sales are
     * the audit trail for birds that physically existed.
     */
    @OneToMany(mappedBy = "license")
    @ToString.Exclude
    @Builder.Default
    private List<Farm> farms = new ArrayList<>();

    @OneToMany(mappedBy = "license")
    @ToString.Exclude
    @Builder.Default
    private List<LicenseHistory> history = new ArrayList<>();
}
