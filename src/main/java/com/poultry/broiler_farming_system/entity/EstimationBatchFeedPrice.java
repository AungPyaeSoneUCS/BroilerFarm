package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * The retail price per bag for each feed type, confirmed and saved against
 * one specific batch. One row per batch (unique batch_id) -- its existence,
 * alongside EstimationBatchMedicinePrice rows, marks that batch as
 * already-estimated and locks it from being estimated again.
 *
 * These values are normally seeded from EstimationBaseConfig at the moment
 * the farmer locks in an estimate, so later admin price changes don't
 * retroactively alter an already-locked batch's numbers.
 */
@Entity
@Table(name = "estimation_batch_feed_price")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class EstimationBatchFeedPrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false, unique = true)
    private Batch batch;

    @Column(name = "chick_feed_price_per_bag", nullable = false, precision = 10, scale = 2)
    private BigDecimal chickFeedPricePerBag;

    @Column(name = "grower_feed_price_per_bag", nullable = false, precision = 10, scale = 2)
    private BigDecimal growerFeedPricePerBag;

    @Column(name = "finisher_feed_price_per_bag", nullable = false, precision = 10, scale = 2)
    private BigDecimal finisherFeedPricePerBag;

    // The ACTUAL per-chick price -- editable on the cost page as invoices
    // arrive, same as the three feed prices above. Nullable only for batches
    // locked before this column existed; readers fall back to
    // estimatedPricePerChick for those (see BatchEstimationPriceServiceImpl).
    @Column(name = "price_per_chick", precision = 10, scale = 2)
    private BigDecimal pricePerChick;

    // ---- The frozen estimate -------------------------------------------
    //
    // The three columns above are the ACTUAL prices: the farmer edits them on
    // the cost page as real invoices arrive. These four are the ESTIMATE,
    // written once at lock time and never touched again -- without them the
    // first price adjustment would erase the very figures the variance report
    // has to compare against.
    //
    // price_per_chick is frozen here too because the live one lives in
    // estimation_base_config, which an admin can change at any time; a batch's
    // estimate must not move because someone re-priced day-old chicks months
    // later.
    //
    // Nullable only for rows locked before this existed; the variance service
    // falls back to the actual price for those, which reads as zero variance
    // rather than as a fabricated 100% overrun.
    @Column(name = "estimated_chick_feed_price_per_bag", precision = 10, scale = 2)
    private BigDecimal estimatedChickFeedPricePerBag;

    @Column(name = "estimated_grower_feed_price_per_bag", precision = 10, scale = 2)
    private BigDecimal estimatedGrowerFeedPricePerBag;

    @Column(name = "estimated_finisher_feed_price_per_bag", precision = 10, scale = 2)
    private BigDecimal estimatedFinisherFeedPricePerBag;

    @Column(name = "estimated_price_per_chick", precision = 10, scale = 2)
    private BigDecimal estimatedPricePerChick;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
