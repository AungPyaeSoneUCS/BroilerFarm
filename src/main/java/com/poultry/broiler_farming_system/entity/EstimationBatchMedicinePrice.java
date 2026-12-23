package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A farmer's confirmed retail price for one medicine, saved against one
 * specific batch. Distinct from EstimationMedicineConfig.pricePerUnit (the
 * admin's fixed default) -- this is the price actually locked in for that
 * batch's estimate, persisted per batch so the calculator remembers it.
 */
@Entity
@Table(name = "estimation_batch_medicine_price",
        uniqueConstraints = @UniqueConstraint(columnNames = {"batch_id", "medicine_config_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class EstimationBatchMedicinePrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "medicine_config_id", nullable = false)
    private EstimationMedicineConfig medicineConfig;

    // The ACTUAL price -- editable on the cost page as invoices arrive.
    @Column(name = "retail_price_per_bottle", nullable = false, precision = 10, scale = 2)
    private BigDecimal retailPricePerBottle;

    // The ESTIMATE, frozen at lock time and never updated. See
    // EstimationBatchFeedPrice for why the two have to be kept apart.
    // Nullable only for rows locked before this column existed.
    @Column(name = "estimated_price_per_bottle", precision = 10, scale = 2)
    private BigDecimal estimatedPricePerBottle;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
