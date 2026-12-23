package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// One row = one chicken-count range and the Premium fee for a batch that
// falls in it. Replaces the old single "batch_registration_fee_tiers"
// text-blob SystemConfiguration value -- see
// PremiumFeeTierServiceImpl.findFeeForChickenCount for the lookup that used
// to be a manual line-parser and is now a plain repository query.
@Entity
@Table(name = "premium_fee_tiers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class PremiumFeeTier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(name = "min_chicken_count", nullable = false)
    private Integer minChickenCount;

    @Column(name = "max_chicken_count", nullable = false)
    private Integer maxChickenCount;

    @Column(name = "fee_amount", precision = 12, scale = 2, nullable = false)
    private BigDecimal feeAmount;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
