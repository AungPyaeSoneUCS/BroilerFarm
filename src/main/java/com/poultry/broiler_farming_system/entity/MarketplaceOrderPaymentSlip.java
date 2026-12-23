package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/**
 * One KPay transfer toward a {@link MarketplaceOrder}. KPay caps a single
 * transfer at 10 lakh (1,000,000) MMK, so an order whose total exceeds that
 * is paid in several transfers -- one row here per transfer, each with its
 * own amount, full transaction reference (not just the last 6 digits: with
 * several transfers per order, the seller needs the whole reference to tell
 * them apart on their KPay statement), and slip image.
 *
 * <p>{@code transactionReference} is checked for reuse across every slip on
 * the platform the same way the old single-slip {@code transactionLast6} was
 * -- see MarketplaceOrderServiceImpl.buildPaymentSlips and
 * db/migration/marketplace_order_payment_slips.sql for the backing unique
 * index.
 */
@Entity
@Table(name = "marketplace_order_payment_slips", indexes = {
        @Index(name = "idx_mops_order", columnList = "marketplace_order_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class MarketplaceOrderPaymentSlip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "marketplace_order_id", nullable = false)
    @ToString.Exclude
    private MarketplaceOrder order;

    // 1-based display/entry order -- the order the buyer filled the rows in,
    // preserved so the seller's verification table and the buyer's voucher
    // both list transfers in the same order every time they're rendered.
    @Column(name = "sequence_no", nullable = false)
    private Integer sequenceNo;

    @Column(name = "transfer_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal transferAmount;

    @Column(name = "transaction_reference", nullable = false, length = 100)
    private String transactionReference;

    @Column(name = "slip_image_url", nullable = false, length = 500)
    private String slipImageUrl;
}
