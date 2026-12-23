package com.poultry.broiler_farming_system.dto.marketplace;

import java.math.BigDecimal;

// JSON body for a farmer submitting an offer/proposal against a demand post.
//
// The seller's location, phone and payment methods are deliberately NOT here:
// they are read from the farmer's own profile server-side, exactly as the
// offer form shows them read-only. Accepting them from the client would let a
// farmer quote contact details that aren't theirs.
//
// offeredPrice is the price per viss (တစ်ပိဿာဈေး) and averageWeight the
// average weight per bird (ပျမ်းမျှပိဿာ); together they are what makes the
// buyer's checkout total computable, so submitOffer requires both.
//
// batchId is now REQUIRED (it used to be optional). An offer is a firm promise
// to deliver a specific number of birds, so it has to say which ကြက်ခြံ they
// come out of -- otherwise there is no stock to check the quantity against, no
// farm name to print on the buyer's order, and nothing for the accepted order
// to deduct from. It must reference one of the caller's own ACTIVE + started
// batches, and that batch must hold at least offeredQuantity birds. All three
// are validated in BuyRequestOfferServiceImpl.submitOffer.
//
// There is no weightUnit here any more. The offer form no longer offers a unit
// choice -- averageWeight is always ပိဿာ -- so submitOffer stores WeightUnit.VISS
// unconditionally. The column stays on BuyRequestOffer so offers recorded in KG
// before this change keep rendering with the unit they were quoted in.
public record SubmitOfferRequest(
        BigDecimal offeredPrice,
        Integer offeredQuantity,
        Long batchId,
        // ကြက်ခြံ၏နေရပ်လိပ်စာ အတိအကျ
        String farmAddress,
        // ပျမ်းမျှပိဿာ (always ပိဿာ -- no unit selection)
        BigDecimal averageWeight,
        String message
) {
}
