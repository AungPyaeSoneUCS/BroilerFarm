package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Admin-configured medicine baseline. The admin benchmarks how much total
 * volume a standard batch (EstimationBaseConfig.benchmarkBatchSize birds)
 * needs, and how much volume one purchasable bottle/pack holds. pricePerUnit
 * is the authoritative, fixed price used dynamically by the calculator.
 *
 * The calculator scales adminBaselineVolume by the farmer's actual chick
 * count, then divides by volumePerBottle (rounded up) to get bottles to buy,
 * and multiplies by pricePerUnit to get the medicine cost.
 */
@Entity
@Table(name = "estimation_medicine_config")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class EstimationMedicineConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(name = "medicine_name", nullable = false, unique = true, length = 150)
    private String medicineName;

    /** Total volume required to treat one benchmark batch (see EstimationBaseConfig.benchmarkBatchSize). */
    @Column(name = "admin_baseline_volume", precision = 10, scale = 4)
    private BigDecimal adminBaselineVolume;

    /** How much volume is in one purchasable bottle/pack. Divisor when converting required volume into bottles to buy. */
    @Column(name = "volume_per_bottle", precision = 10, scale = 4)
    private BigDecimal volumePerBottle;

    @Column(name = "unit", length = 30)
    private String unit;

    /** Admin's fixed retail price per bottle, used directly in dynamic calculations. */
    @Column(name = "price_per_unit", nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerUnit;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
