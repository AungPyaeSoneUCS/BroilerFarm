package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;
import java.util.List;

/**
 * Full cost breakdown produced by EstimationCalculationService, computed
 * dynamically from whatever prices are currently set in
 * estimation_base_config / estimation_medicine_config.
 */
public record EstimationCalculationResult(
        int chickCount,

        // The per-chick price that chickCost() was actually derived from, i.e.
        // chickCost == pricePerChick * chickCount.
        //
        // Added so the voucher can print a unit price beside the total, the way
        // the feed and medicine lines already do. It is deliberately the price
        // USED rather than a lookup of the current admin price, because the two
        // are not always the same: a locked batch is costed with the per-chick
        // price frozen at lock time (see
        // EstimationCalculationService.calculateForBatch with an override).
        // Exposing anything else here would let a voucher print a unit price
        // that does not multiply out to its own total.
        BigDecimal pricePerChick,

        BigDecimal chickCost,
        List<FeedLineItem> feedLineItems,
        BigDecimal totalFeedCost,
        List<MedicineLineItem> medicineLineItems,
        BigDecimal totalMedicineCost,
        BigDecimal grandTotal
) {
    public record FeedLineItem(
            String feedType,
            BigDecimal bagsNeeded,
            BigDecimal pricePerBag,
            BigDecimal lineCost
    ) {
    }

    public record MedicineLineItem(
            Long medicineConfigId,
            String medicineName,
            BigDecimal bottlesNeeded,
            BigDecimal pricePerUnit,
            BigDecimal lineCost
    ) {
    }
}
