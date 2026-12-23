package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.RequestStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * သက်တမ်းတိုး လျှောက်လွှာ -- a request to extend a licence's expiry date.
 *
 * <p>There is deliberately NO capacity field on this entity. The business rule
 * is that renewing never raises capacity, and the cheapest way to guarantee
 * that is to leave nowhere to put a capacity on a renewal -- a future
 * maintainer cannot "just add it to the renewal form" without first noticing
 * this comment and the missing column. A farmer wanting both files a
 * LicenseCapacityChangeRequest as well; the history then records
 * RENEWAL_AND_CAPACITY_CHANGE, but only because two approvals happened.
 */
@Entity
@Table(name = "license_renewal_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class LicenseRenewalRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "license_id", nullable = false)
    @ToString.Exclude
    private License license;

    /**
     * Denormalised from license.farmer so admin queues can filter by farmer
     * without joining through licences. Set by the service, never by the client.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @ToString.Exclude
    private User farmer;

    /** The new expiry the farmer is asking for, from the renewed document. */
    @Column(name = "requested_expiry", nullable = false)
    private LocalDate requestedExpiry;

    /** Scan of the renewed licence. Effectively mandatory for approval. */
    @Column(name = "document_url", length = 500)
    private String documentUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private RequestStatus status = RequestStatus.PENDING;

    @Column(name = "farmer_note", length = 500)
    private String farmerNote;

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
