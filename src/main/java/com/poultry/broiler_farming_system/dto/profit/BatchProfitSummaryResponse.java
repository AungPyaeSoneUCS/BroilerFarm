package com.poultry.broiler_farming_system.dto.profit;

import com.poultry.broiler_farming_system.entity.enums.BatchStatus;

import java.math.BigDecimal;
import java.util.List;

/**
 * One batch's profit line, sized for a card in a grid rather than the full
 * detail page.
 *
 * <p>The cost fields are the SAME four lines the expense/cost management page
 * renders ({@code sumChickCost} / {@code sumFeedCost} / {@code sumMedicineCost}
 * / {@code sumGeneralExpense}), carrying the same
 * values -- this record is projected straight from
 * {@link BatchProfitAnalysisResponse}, which is what that page already calls,
 * so there is exactly one implementation of "what does a batch cost" in the
 * system. A card and the detail page can never disagree, because neither one
 * computes anything.
 *
 * <p>Every BigDecimal is non-null (the service substitutes zero) except
 * {@code profitMarginPercent}, which is null when total cost is zero -- there
 * is no margin to express, and "0%" would read as break-even. Same contract as
 * {@link BatchProfitAnalysisResponse}.
 */
public record BatchProfitSummaryResponse(
        Long batchId,
        Integer batchNumber,
        String batchName,
        BatchStatus status,
        Boolean isStarted,

        // ---- ကုန်ကျစရိတ် (same four lines as the cost management page) ----
        BigDecimal chickCost,
        BigDecimal feedCost,
        BigDecimal medicineCost,
        BigDecimal generalExpense,
        BigDecimal totalCost,

        // ---- ဝင်ငွေ ----
        BigDecimal totalRevenue,

        // ---- အမြတ် ----
        BigDecimal netProfit,
        BigDecimal profitMarginPercent,

        // ---- ကြက်အရေအတွက် ----
        // Same contract as {@link BatchProfitAnalysisResponse}: initial is
        // birds PURCHASED (what the costs are priced against), live is what is
        // still breathing, remaining is what is alive AND unsold. All three are
        // null for a batch that never started, alongside the money fields.
        Integer initialChickenCount,
        Integer mortalityCount,
        Integer liveChickenCount,
        Integer remainingCount,
        boolean soldOut,

        // False while the batch still has birds to sell or has no locked cost
        // estimate. The card labels the figure provisional in that case, for
        // the same reason the detail page does.
        boolean complete,
        List<String> pendingNotes,

        // False for a batch that has never started -- still waiting on the
        // premium payment or the admin's approval. Every money field above is
        // null in that case, NOT zero: this listing has to keep rendering the
        // batch (the farmer needs to see it exists and why it is locked), and
        // a zero would read as a real break-even result. The card renders a
        // locked state off this flag rather than any figure.
        boolean profitEligible,
        // Myanmar-language explanation, null when profitEligible is true.
        String ineligibleReason,

        // True once the farmer has clicked "စာရင်းချုပ်ရန်" (BatchProfitServiceImpl.finalizeCost)
        // for this batch -- a one-way switch independent of {@code status}, so
        // a batch can be finalized while still ACTIVE (mid-cycle, if the
        // farmer chooses to close the books early). The frontend only shows
        // the actual အမြတ်/ဝင်ငွေ figures once this is true OR status is
        // COMPLETED: revenue keeps moving on an open batch, so a "profit" read
        // mid-cycle is not a real result, only a snapshot of an unfinished sum.
        boolean isCostFinalized
) {
}
