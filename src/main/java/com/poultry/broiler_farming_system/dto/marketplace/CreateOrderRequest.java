package com.poultry.broiler_farming_system.dto.marketplace;

// multipart/form-data body for POST /api/v1/marketplace-orders. The slips
// themselves arrive as two parallel parts, matched up by index in
// MarketplaceOrderServiceImpl.buildPaymentSlips:
//   paymentSlipsJson  -- a JSON array of PaymentSlipInput (amount + full
//                        transaction reference), one per KPay transfer.
//   paymentSlipImages -- the slip image files, same order, same count.
// KPay caps a single transfer at 10 lakh MMK, so an order above that is paid
// (and therefore submitted) in several transfers.
//
// Deliberately absent: price, average weight and total amount. Those are
// snapshotted server-side off the sell post so a buyer cannot post an order
// that claims a price the seller never advertised.
public record CreateOrderRequest(
        Long salesPostId,
        Integer quantity,
        String paymentSlipsJson,
        // Which of the seller's saved payment methods the buyer paid into.
        // Optional -- the buyer may have paid by an arrangement not on file.
        Long sellerPaymentMethodId,
        // Optional overrides of the buyer's profile contact details, for when
        // this order should be delivered somewhere other than their usual one.
        String buyerName,
        String buyerPhone,
        String buyerLocation) {
}
