package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.OfferStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// A farmer's offer/proposal against a buyer's demand post (BuyRequest). The
// farmer can match one of their active batches (`batch`) and quote a price /
// quantity. The buyer reviews the offers on their "My Buy Posts" dashboard and
// accepts one -> it becomes ACCEPTED (reserved) and an order is created from
// it. Partial fulfillment: the buyer may accept SEVERAL offers this way
// against the same request, as long as their combined offeredQuantity still
// fits under the request's target (see acceptOffer()'s capacity check); the
// request is only marked FULFILLED, and every other still-live offer only
// auto-DECLINED, once the CUMULATIVE confirmed quantity across all of a
// request's confirmed orders reaches that target -- see
// BuyRequestOfferServiceImpl.acceptOffer and
// MarketplaceOrderServiceImpl.accept. Mirrors BuyRequest's Lombok/JPA style.
@Entity
@Table(name = "buy_request_offers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class BuyRequestOffer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buy_request_id", nullable = false)
    @ToString.Exclude
    private BuyRequest buyRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @ToString.Exclude
    private User farmer;

    // The active batch the farmer is matching to this demand. Optional -- a
    // farmer may make an offer without pinning a specific batch.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id")
    @ToString.Exclude
    private Batch batch;

    // Unit price the farmer is quoting -- interpreted per `priceUnit`, which
    // is PER_VISS for every offer the current form produces (တစ်ပိဿာဈေး).
    // The column keeps its original name so existing rows survive.
    @Column(name = "offered_price", precision = 12, scale = 2)
    private BigDecimal offeredPrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "price_unit", length = 20)
    @Builder.Default
    private PriceUnit priceUnit = PriceUnit.PER_VISS;

    @Column(name = "offered_quantity")
    private Integer offeredQuantity;

    // NEW: the exact farm address the birds would be collected from
    // (ကြက်ခြံ၏နေရပ်လိပ်စာ အတိအကျ). Distinct from the farmer's profile
    // location, which is only a Division/State.
    @Column(name = "farm_address", length = 500)
    private String farmAddress;

    // NEW: average weight per bird (ပျမ်းမျှပိဿာ) + its unit. Together with
    // offeredPrice/priceUnit this is what makes the buyer's checkout total
    // computable -- see MarketplaceOrderServiceImpl.computeTotal, which prices
    // an offer with exactly the same rule it applies to a sell post.
    @Column(name = "average_weight", precision = 10, scale = 2)
    private BigDecimal averageWeight;

    @Enumerated(EnumType.STRING)
    @Column(name = "weight_unit", length = 10)
    @Builder.Default
    private WeightUnit weightUnit = WeightUnit.VISS;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private OfferStatus status = OfferStatus.PENDING;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;
}
