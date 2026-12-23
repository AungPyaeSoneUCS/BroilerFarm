package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.MarketplaceOrderPaymentSlip;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketplaceOrderPaymentSlipRepository extends JpaRepository<MarketplaceOrderPaymentSlip, Long> {

    // Uniqueness guard for the full transaction reference -- same reasoning
    // as the old MarketplaceOrderRepository.existsByTransactionLast6 this
    // replaces: one reference identifies one real transfer, so it must never
    // appear on two slips (on the same order or different ones), or a buyer
    // could paste one transfer's reference onto several rows to fake having
    // made multiple payments. Backed by a DB-level unique index -- see
    // db/migration/marketplace_order_payment_slips.sql -- for the same
    // race-condition-proof reason the old column had one.
    boolean existsByTransactionReference(String transactionReference);
}
