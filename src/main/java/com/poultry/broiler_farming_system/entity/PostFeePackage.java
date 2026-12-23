package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// A selectable posting-extension package (e.g. "6 Months" / "1 Year"),
// replacing the old single duration+fee SystemConfiguration pair. A
// farmer picks one by id when submitting a POSTING_EXTENSION payment; its
// durationMonths/feeAmount are then snapshotted onto that PaymentTransaction
// -- see PaymentTransaction.postingExtensionDurationMonths's Javadoc.
@Entity
@Table(name = "post_fee_packages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class PostFeePackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(name = "package_name", nullable = false, length = 100)
    private String packageName;

    @Column(name = "duration_months", nullable = false)
    private Integer durationMonths;

    @Column(name = "fee_amount", precision = 12, scale = 2, nullable = false)
    private BigDecimal feeAmount;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "display_order", nullable = false)
    @Builder.Default
    private Integer displayOrder = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
