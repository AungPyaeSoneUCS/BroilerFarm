package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;
import java.util.List;

public record BatchEstimationResponse(
        boolean locked,

        // The per-chick price frozen when this batch was locked
        // (EstimationBatchFeedPrice.estimatedPricePerChick).
        //
        // Needed by the estimate page so a locked batch shows the unit price
        // the farmer actually committed to rather than whatever an admin has
        // since set in estimation_base_config. The voucher already prints the
        // frozen figure; without this field the two documents would disagree
        // about the same batch, which is worse than showing nothing.
        //
        // Null in two cases, and the client falls back to the live admin price
        // for both: an unlocked batch (nothing frozen yet), and a row locked
        // before the estimated_price_per_chick column existed.
        BigDecimal pricePerChick,

        // The ACTUAL per-chick price -- editable on the cost page as real
        // invoices arrive, same as the feed/medicine prices below. Falls back
        // to the frozen estimate above for a batch locked before this column
        // existed, so the input still starts populated rather than blank.
        BigDecimal actualPricePerChick,

        BigDecimal chickFeedPricePerBag,
        BigDecimal growerFeedPricePerBag,
        BigDecimal finisherFeedPricePerBag,

        // The frozen feed-price estimate, alongside each actual price above --
        // lets the cost page show what was budgeted next to what the farmer is
        // correcting it to, without a second round trip.
        BigDecimal estimatedChickFeedPricePerBag,
        BigDecimal estimatedGrowerFeedPricePerBag,
        BigDecimal estimatedFinisherFeedPricePerBag,

        List<BatchMedicinePriceResponse> medicinePrices
) {
}
