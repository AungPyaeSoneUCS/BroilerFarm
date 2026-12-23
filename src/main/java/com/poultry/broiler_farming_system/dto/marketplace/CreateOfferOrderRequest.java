package com.poultry.broiler_farming_system.dto.marketplace;

// multipart/form-data body for POST /api/v1/marketplace-orders/from-offer --
// the buyer accepting a farmer's offer on their own demand post and paying for
// it in the same step. Same paired-parts slip shape as CreateOrderRequest --
// see that record's comment -- because KPay's 10-lakh-per-transfer cap
// applies here too.
//
// Quantity, average weight and price are absent by design: all three come from
// the offer the farmer submitted, so a buyer cannot accept an offer on terms
// the farmer never quoted. The only things the buyer contributes are which
// wallet they paid into and the slip(s).
public record CreateOfferOrderRequest(
        Long offerId,
        String paymentSlipsJson,
        Long sellerPaymentMethodId,
        // Optional overrides of the buyer's profile contact details, for when
        // this delivery should go somewhere other than their usual address.
        String buyerName,
        String buyerPhone,
        String buyerLocation) {
}
