package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.RequestStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * ကန့်သတ်ချက် ပြင်ဆင် လျှောက်လွှာ -- a request to change a licence's approved
 * capacity (e.g. 2,000 -> 3,000). Requires admin approval; capacity never moves
 * on its own, and never as a side effect of a renewal.
 */
@Entity
@Table(name = "license_capacity_change_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class LicenseCapacityChangeRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "license_id", nullable = false)
    @ToString.Exclude
    private License license;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @ToString.Exclude
    private User farmer;

    /**
     * The licence's capacity AT REQUEST TIME, copied rather than read live at
     * approval.
     *
     * <p>An admin clearing a queue three weeks later is approving a specific
     * change -- "2,000 to 3,000" -- not an instruction to "set it to 3,000
     * whatever it is now". If another request moved the licence to 2,500 in the
     * meantime, silently applying this one would discard that change without
     * anyone seeing it happen. LicenseServiceImpl compares this against the
     * live value on approval and refuses the mismatch, sending it back for a
     * fresh decision.
     */
    @Column(name = "current_capacity", nullable = false)
    private Integer currentCapacity;

    @Column(name = "requested_capacity", nullable = false)
    private Integer requestedCapacity;

    @Column(length = 500)
    private String reason;

    /** Supporting document from the authority, where one exists. */
    @Column(name = "document_url", length = 500)
    private String documentUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private RequestStatus status = RequestStatus.PENDING;

    @Column(name = "admin_note", length = 500)
    private String adminNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    @ToString.Exclude
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
