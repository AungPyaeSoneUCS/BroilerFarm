package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * ခြံမှ တိုက်ရိုက် ရောင်းချမှု -- a direct farm-gate sale the farmer records by
 * hand, as opposed to a marketplace order the system already knows about.
 *
 * <p>Both kinds count toward the same two running figures for a batch: how
 * many birds have left it, and how much money came in. The batch is "sold
 * out" once online + offline quantities reach its bird count, which is what
 * closes the revenue side of the profit analysis.
 *
 * <p>{@code totalAmount} is stored rather than derived on read: it is what the
 * buyer actually paid, and the farmer may have rounded or discounted away from
 * quantity x weight x price. The service computes a suggested figure with the
 * same {@code MarketplacePricing} rule the online side uses, but a value the
 * farmer supplies wins.
 */
@Entity
@Table(name = "offline_sales", indexes = {
        @Index(name = "idx_offline_sales_batch", columnList = "batch_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class OfflineSale {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    @ToString.Exclude
    private Batch batch;

    // ဝယ်ယူသူ အမည် -- free text; an offline buyer has no account here.
    @Column(name = "buyer_name", length = 150)
    private String buyerName;

    @Column(name = "buyer_phone", length = 30)
    private String buyerPhone;

    // ရောင်းချသည့် အကောင်ရေ
    @Column(nullable = false)
    private Integer quantity;

    // ပျမ်းမျှပိဿာ -- nullable, since a per-bird sale needs no weight.
    @Column(name = "average_weight", precision = 10, scale = 2)
    private BigDecimal averageWeight;

    @Enumerated(EnumType.STRING)
    @Column(name = "weight_unit", length = 10)
    @Builder.Default
    private WeightUnit weightUnit = WeightUnit.VISS;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "price_unit", nullable = false, length = 20)
    @Builder.Default
    private PriceUnit priceUnit = PriceUnit.PER_VISS;

    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "sale_date", nullable = false)
    private LocalDate saleDate;

    @Column(length = 255)
    private String note;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
