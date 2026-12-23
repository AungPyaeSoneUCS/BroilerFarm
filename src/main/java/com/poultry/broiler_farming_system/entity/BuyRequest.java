package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.DemandStatus;
import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "buy_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class BuyRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    @ToString.Exclude
    private User creator;

    @Column(nullable = false, length = 200)
    private String title;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String description;

    @Column
    private Integer quantity;

    // NEW (demand-post fields): desired size/weight of birds (free text, e.g.
    // "1.8 - 2.0 kg" / "ပိဿာ ၂"), the buyer's target price, and the date the
    // buyer needs the birds by. All optional -- an empty demand is still valid.
    @Column(name = "size_weight", length = 120)
    private String sizeWeight;

    @Column(name = "target_price", precision = 12, scale = 2)
    private BigDecimal targetPrice;

    @Column(name = "required_date")
    private LocalDate requiredDate;

    @Column(length = 255)
    private String location;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(name = "contact_phone", length = 30)
    private String contactPhone;

    // NEW: admin-approval workflow -- replaces the old pay-to-post gate.
    // Only APPROVED requests appear in the public marketplace listing (see
    // BuyRequestRepository.findByStatusOrderByCreatedDateDesc).
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private PostStatus status = PostStatus.PENDING;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_admin_id")
    @ToString.Exclude
    private User reviewedByAdmin;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    // NEW: demand lifecycle, independent of the moderation `status` above.
    // Starts OPEN; becomes FULFILLED either manually (the buyer marks it
    // complete, BuyRequestServiceImpl.markFulfilled) or automatically once
    // enough farmers' orders have been confirmed to cumulatively cover
    // `quantity` (MarketplaceOrderServiceImpl.accept) -- accepting an offer
    // only reserves it and does not by itself fulfil the request; partial
    // fulfillment means several offers can be accepted/confirmed against the
    // same request over time, each one moving it closer to its target, see
    // BuyRequestOfferServiceImpl.acceptOffer's javadoc. Either completion
    // route auto-declines every other still-live offer, see
    // BuyRequestOfferService.autoDeclineOtherOffers. Only an APPROVED + OPEN
    // request appears in the public feed and accepts offers.
    @Enumerated(EnumType.STRING)
    @Column(name = "demand_status", nullable = false, length = 20)
    @Builder.Default
    private DemandStatus demandStatus = DemandStatus.OPEN;

    @Column(name = "fulfilled_at")
    private LocalDateTime fulfilledAt;

    // The winning offer, set when the buyer accepts one (null for a manual
    // fulfillment with no linked offer).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fulfilled_with_offer_id")
    @ToString.Exclude
    private BuyRequestOffer fulfilledWithOffer;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;
}
