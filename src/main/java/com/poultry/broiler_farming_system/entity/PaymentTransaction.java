package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.PaymentStatus;
import com.poultry.broiler_farming_system.entity.enums.PaymentType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_transactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class PaymentTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @ToString.Exclude
    private User user;

    // Nullable -- required for BATCH_REGISTRATION, but POSTING_EXTENSION is
    // now account-wide (not tied to any specific batch), so it's submitted
    // and stored with no batch at all. "Required for one type but not the
    // other" is enforced in PaymentTransactionServiceImpl, not here -- a
    // single column can't conditionally require itself based on a sibling
    // column's value at the JPA/DB level.
    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "batch_id", nullable = true)
    @ToString.Exclude
    private Batch batch;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_type", nullable = false, length = 30)
    private PaymentType paymentType;

    // Snapshot of PaymentChannel.methodName at submission time -- not a
    // foreign key, see the class-level note below and this field's earlier
    // Javadoc revision for why.
    @Column(name = "payment_method", length = 50)
    private String paymentMethod;

    @Column(name = "payment_phone_number", length = 30)
    private String paymentPhoneNumber;

    // Snapshot of PostFeePackage.durationMonths at submission time, only
    // ever set for paymentType == POSTING_EXTENSION. Same reasoning as
    // paymentMethod: PostFeePackageServiceImpl.delete() is a hard delete,
    // so this can't be a live foreign key -- an approved-but-not-yet-
    // reviewed request must still know its duration even if the admin
    // deletes or edits that package before reviewing it. See
    // PaymentTransactionServiceImpl.applyApprovalEffect, which reads this
    // instead of a SystemConfiguration value now.
    @Column(name = "posting_extension_duration_months")
    private Integer postingExtensionDurationMonths;

    /**
     * The last SIX digits of the farmer's real transfer reference, typed in by
     * the farmer at submission time so the reviewing admin can match this
     * request against the bank / mobile-money record instead of relying on the
     * screenshot alone.
     *
     * Same concept, column name and six-digit shape as
     * MarketplaceOrder.transactionLast6 -- deliberately consistent, so both
     * halves of the app mean the same thing by "ငွေလွှဲနံပါတ်".
     *
     * NOT declared unique = true here: spring.jpa.hibernate.ddl-auto=update
     * would try to add that index on every startup and FAIL on a database that
     * already holds duplicates, which stops the application from booting. The
     * index ships as a migration instead -- see
     * db/migration/payment_transaction_last6.sql -- exactly as the marketplace
     * one does.
     *
     * Nullable so the rows that predate this column stay readable.
     */
    @Column(name = "transaction_last6", length = 6)
    private String transactionLast6;

    @Column(name = "screenshot_url", nullable = false, length = 500)
    private String screenshotUrl;

    // Stamped at submission time from the admin-configured fee for this
    // paymentType -- either the matching PremiumFeeTier (by chicken count)
    // or the chosen PostFeePackage's feeAmount. The amount the farmer
    // actually paid, not whatever the fee happens to be by the time an
    // admin reviews it. Nullable: rows created before this field existed,
    // or submitted before the admin configured a fee/package, have no
    // recorded amount; reports treat those as excluded/zero and call out
    // the gap rather than silently miscounting them as $0 revenue.
    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private PaymentStatus status = PaymentStatus.PENDING;

    @Column(name = "transaction_timestamp", nullable = false)
    private LocalDateTime transactionTimestamp;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_admin_id")
    @ToString.Exclude
    private User reviewedByAdmin;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    // Only ever set when status is REJECTED -- the admin's typed reason,
    // echoed verbatim into the rejection notification sent to the farmer.
    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;
}