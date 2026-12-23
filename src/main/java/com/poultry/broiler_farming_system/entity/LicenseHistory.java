package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.LicenseHistoryAction;
import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One immutable snapshot of a licence's state, appended on every change.
 *
 * <p>APPEND-ONLY. Nothing updates or deletes these rows -- there are no setters
 * used after construction and no service method that writes to an existing row.
 * The licences table answers "what is true now"; this answers "what was true in
 * March", which is the question that gets asked during a dispute over whether a
 * batch was legally placed.
 *
 * <p>capacity, issueDate and expiryDate are FULL copies rather than deltas so a
 * row is readable on its own years later without replaying the ones before it.
 */
@Entity
@Table(name = "license_history",
       uniqueConstraints = @UniqueConstraint(name = "uk_license_history_version",
                                             columnNames = {"license_id", "version_no"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class LicenseHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "license_id", nullable = false)
    @ToString.Exclude
    private License license;

    /** Matches License.versionNo at the moment this row was written. */
    @Column(name = "version_no", nullable = false)
    private Integer versionNo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private LicenseHistoryAction action;

    @Column(nullable = false)
    private Integer capacity;

    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @Column(name = "expiry_date", nullable = false)
    private LocalDate expiryDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LicenseStatus status;

    @Column(name = "document_url", length = 500)
    private String documentUrl;

    @Column(length = 500)
    private String note;

    /** Null for rows written by the nightly expiry sweep -- no human acted. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "performed_by")
    @ToString.Exclude
    private User performedBy;

    @CreationTimestamp
    @Column(name = "performed_at", nullable = false, updatable = false)
    private LocalDateTime performedAt;
}
