package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.OrderStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A Buyer's order against a Seller's sell post: the buyer transfers to one of
 * the seller's saved {@link UserPaymentMethod}s across one or more
 * {@link MarketplaceOrderPaymentSlip}s (KPay caps a single transfer at 10
 * lakh MMK, so a large order is paid in several transfers, each with its own
 * slip and transaction reference), and the seller sees it on their
 * "မိမိ၏အရောင်းမှတ်တမ်းနှင့် အော်ဒါများ" page and accepts or rejects.
 *
 * <p>Almost every field here is a <b>snapshot taken at order time</b> rather
 * than a live join, for the same reason PaymentTransaction snapshots its
 * paymentMethod/duration: the seller can edit or delete the post, change their
 * price, or remove a payment method at any point afterwards, and an order --
 * which is a financial record the buyer paid against and both sides can print
 * as a PDF -- must keep saying what was actually agreed. Only {@code salesPost}
 * / {@code seller} / {@code buyer} stay live relationships, and even those are
 * mirrored by snapshot columns where the printed order needs them.
 */
@Entity
@Table(name = "marketplace_orders", indexes = {
        @Index(name = "idx_mo_seller_status", columnList = "seller_id,status"),
        @Index(name = "idx_mo_buyer", columnList = "buyer_id"),
        @Index(name = "idx_mo_post", columnList = "sales_post_id"),
        @Index(name = "idx_mo_offer", columnList = "buy_request_offer_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class MarketplaceOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    // An order has exactly one source, and which one it is says how the deal
    // was struck:
    //
    //   salesPost       -- the buyer ordered off a seller's sell post.
    //   buyRequestOffer -- the buyer accepted a farmer's offer on their own
    //                      demand post, and paid at the same moment.
    //
    // Both are nullable at the column level because neither is present on the
    // other kind of order; requireExactlyOneSource() in
    // MarketplaceOrderServiceImpl is what enforces that precisely one is set,
    // since no single-column DB constraint can express "exactly one of these
    // two" portably.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sales_post_id")
    @ToString.Exclude
    private SalesPost salesPost;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buy_request_offer_id")
    @ToString.Exclude
    private BuyRequestOffer buyRequestOffer;

    // Denormalized from salesPost.creator so the seller's order list is a
    // single indexed lookup instead of a join through sales_posts, and so the
    // order survives as a record of who sold even if the post is deleted.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seller_id", nullable = false)
    @ToString.Exclude
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    @ToString.Exclude
    private User buyer;

    // Buyer contact snapshot -- the seller needs to be able to ring the buyer
    // about *this* order even after the buyer edits their profile.
    @Column(name = "buyer_name", nullable = false, length = 150)
    private String buyerName;

    @Column(name = "buyer_phone", nullable = false, length = 30)
    private String buyerPhone;

    @Column(name = "buyer_location", length = 255)
    private String buyerLocation;

    // Birds requested (တောင်းဆိုသည့် အရေအတွက်).
    @Column(nullable = false)
    private Integer quantity;

    // Post's advertised average bird weight at order time -- also the basis
    // for totalAmount when the price is quoted per viss.
    @Column(name = "average_weight", precision = 10, scale = 2)
    private BigDecimal averageWeight;

    @Enumerated(EnumType.STRING)
    @Column(name = "weight_unit", length = 10)
    private WeightUnit weightUnit;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "price_unit", nullable = false, length = 20)
    private PriceUnit priceUnit;

    // Computed server-side from the snapshot fields above (never accepted from
    // the client) -- see MarketplaceOrderServiceImpl.computeTotal.
    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount;

    // Which of the seller's payment methods the buyer says they paid into.
    // Snapshot, not a FK: UserPaymentMethod rows are hard-deleted.
    @Column(name = "payment_method_name", length = 50)
    private String paymentMethodName;

    @Column(name = "payment_account_number", length = 50)
    private String paymentAccountNumber;

    // LEGACY single-slip fields. Left populated (and NOT NULL at the DB level
    // -- see db/migration/marketplace_order_payment_slips.sql, which must be
    // run before this nullable() relaxation actually takes effect on a
    // populated database; ddl-auto=update will not relax an existing NOT NULL
    // column on its own) for every order placed before the multi-slip
    // workflow. Every order placed from here on leaves both null and records
    // its slips in {@link #paymentSlips} instead -- see that field's comment
    // for why a single order can need more than one transfer.
    @Column(name = "payment_screenshot_url", length = 500)
    private String paymentScreenshotUrl;

    // Last 6 digits of the buyer's (single) transfer reference
    // (ငွေလွှဲနံပါတ် နောက်ဆုံး ၆ လုံး) -- LEGACY, see paymentScreenshotUrl above.
    @Column(name = "transaction_last6", length = 6)
    private String transactionLast6;

    // One row per KPay transfer the buyer made toward this order. KPay caps a
    // single transfer at 10 lakh (1,000,000) MMK, so an order whose total
    // exceeds that has to be split -- MarketplaceOrderServiceImpl computes
    // how many transfers are required and validates that the slips' amounts
    // sum exactly to totalAmount, each within the per-transfer cap. Always at
    // least one row for an order placed after the multi-slip workflow
    // shipped; empty for a legacy order, which carries its one slip in
    // paymentScreenshotUrl/transactionLast6 above instead.
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sequenceNo ASC")
    @Builder.Default
    @ToString.Exclude
    private List<MarketplaceOrderPaymentSlip> paymentSlips = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private OrderStatus status = OrderStatus.PENDING;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    // Drives the sidebar bell: false until the seller opens their Orders tab.
    // Separate from `status` on purpose -- a seller who reads an order but
    // leaves it PENDING while they check their wallet shouldn't keep the bell
    // ringing, and an order that arrives while they're on the page shouldn't
    // be silently swallowed either.
    @Column(name = "seen_by_seller", nullable = false)
    @Builder.Default
    private Boolean seenBySeller = false;

    // The buyer-side mirror, but tracking the seller's *answer* rather than
    // the order itself: true at creation (the buyer just placed it, there is
    // nothing to tell them yet), flipped to false when the seller accepts or
    // rejects, and back to true when the buyer opens their Order History.
    // That's what the unread badge on the buyer's sidebar counts.
    //
    // Named for the response rather than the order because "seen" alone would
    // be ambiguous here -- the buyer has obviously seen an order they placed.
    @Column(name = "response_seen_by_buyer", nullable = false)
    @Builder.Default
    private Boolean responseSeenByBuyer = true;

    @CreationTimestamp
    @Column(name = "ordered_at", nullable = false, updatable = false)
    private LocalDateTime orderedAt;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;
}
