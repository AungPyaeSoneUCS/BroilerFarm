package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * ကြက်ချေး ရောင်းရငွေ -- manure sold off a batch, at most one row per batch.
 *
 * <p><b>Both figures are deliberately nullable.</b> Manure income is optional:
 * plenty of farmers give it away, spread it on their own land, or simply have
 * not sold it yet when they open the profit page. A farmer who has only
 * counted the bags but not agreed a price must be able to save that much
 * without inventing a number.
 *
 * <p>The consequence is that nothing may multiply these two straight out of
 * the entity. {@link #getRevenue()} is the only place that combines them, and
 * it treats either missing value as "no revenue yet" rather than as zero-times-
 * something — the distinction matters because a null price is unknown, not
 * free. Callers get {@link BigDecimal#ZERO}, never null, so the profit
 * arithmetic downstream can stay plain.
 */
@Entity
@Table(name = "batch_manure_revenue")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class BatchManureRevenue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false, unique = true)
    @ToString.Exclude
    private Batch batch;

    // ကြက်ချေးအိတ် အရေအတွက် -- NULL means "not recorded yet".
    @Column(name = "bag_count")
    private Integer bagCount;

    // တစ်အိတ်ဈေး -- NULL means "not priced yet".
    @Column(name = "price_per_bag", precision = 12, scale = 2)
    private BigDecimal pricePerBag;

    @Column(length = 255)
    private String note;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Manure revenue, or {@link BigDecimal#ZERO} when either half is missing.
     * Never returns null, so every caller can add it without a guard.
     */
    public BigDecimal getRevenue() {
        if (bagCount == null || pricePerBag == null) {
            return BigDecimal.ZERO;
        }
        return pricePerBag.multiply(BigDecimal.valueOf(bagCount));
    }
}
