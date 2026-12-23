package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Singleton row (id is always 1) holding the admin's fixed, per-bag prices
 * for each feed type, the benchmark batch size that medicine baseline
 * volumes are calculated against, and the bags-needed-per-1000-birds rate
 * for each feed type.
 *
 * Used dynamically by the calculator as:
 *   bagsNeeded  = (chickCount * bagsPer1000) / 1000
 *   feedCost    = bagsNeeded * pricePerBag
 */
@Entity
@Table(name = "estimation_base_config")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EstimationBaseConfig {

    @Id
    private Long id; // always 1L -- see EstimationConfigServiceImpl.getOrCreateBaseConfig()

    @Column(name = "chick_feed_price_per_bag", precision = 10, scale = 2)
    private BigDecimal chickFeedPricePerBag;

    @Column(name = "grower_feed_price_per_bag", precision = 10, scale = 2)
    private BigDecimal growerFeedPricePerBag;

    @Column(name = "broiler_layer_feed_price_per_bag", precision = 10, scale = 2)
    private BigDecimal broilerLayerFeedPricePerBag;

    @Column(name = "price_per_chick", precision = 10, scale = 2)
    private BigDecimal pricePerChick;

    /** Standard benchmark batch size (birds) that every medicine's adminBaselineVolume is calculated against. */
    @Column(name = "benchmark_batch_size")
    private Long benchmarkBatchSize;

    /** Bags of chick feed needed per 1,000 birds. */
    @Column(name = "chick_feed_bags_per_1000", precision = 10, scale = 4)
    private BigDecimal chickFeedBagsPer1000;

    /** Bags of grower feed needed per 1,000 birds. */
    @Column(name = "grower_feed_bags_per_1000", precision = 10, scale = 4)
    private BigDecimal growerFeedBagsPer1000;

    /** Bags of finisher/broiler-layer feed needed per 1,000 birds. */
    @Column(name = "broiler_layer_feed_bags_per_1000", precision = 10, scale = 4)
    private BigDecimal broilerLayerFeedBagsPer1000;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "updated_by_admin_id")
    private Long updatedByAdminId;
}
