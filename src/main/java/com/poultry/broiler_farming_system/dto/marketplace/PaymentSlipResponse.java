package com.poultry.broiler_farming_system.dto.marketplace;

import java.math.BigDecimal;

// One MarketplaceOrderPaymentSlip, as shown to both sides of the order: the
// seller verifies each row against their own KPay statement, and the buyer's
// order-history / printable voucher lists the same rows back to them.
public record PaymentSlipResponse(
        Long id,
        Integer sequenceNo,
        BigDecimal transferAmount,
        String transactionReference,
        String slipImageUrl) {
}
