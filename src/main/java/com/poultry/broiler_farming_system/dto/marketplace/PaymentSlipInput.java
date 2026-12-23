package com.poultry.broiler_farming_system.dto.marketplace;

import java.math.BigDecimal;

// One element of the JSON array a buyer sends as CreateOrderRequest
// .paymentSlipsJson / CreateOfferOrderRequest.paymentSlipsJson -- the image
// for this row arrives separately, as the same-index entry of the
// "paymentSlipImages" multipart part. See
// MarketplaceOrderServiceImpl.buildPaymentSlips for how the two are zipped
// back together and validated.
public record PaymentSlipInput(
        BigDecimal transferAmount,
        String transactionReference) {
}
