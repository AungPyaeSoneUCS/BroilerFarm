package com.poultry.broiler_farming_system.dto.profit;

import java.math.BigDecimal;
import java.util.List;

/**
 * The whole picture for one batch: what it cost, what it earned, and the
 * difference.
 *
 * <p>Every BigDecimal here is non-null -- the service substitutes zero for
 * anything unrecorded, so the JSP can render each figure without a guard.
 * {@code complete} is what tells the farmer whether the profit line is worth
 * believing: it is false while the batch still has birds to sell or has no
 * locked cost estimate, and the UI labels the number provisional in that case.
 */
public record BatchProfitAnalysisResponse(
        Long batchId,
        String batchName,

        // ---- ကုန်ကျစရိတ် ----
        BigDecimal chickCost,
        BigDecimal feedCost,
        BigDecimal medicineCost,
        // အထွေထွေ ကုန်ကျစရိတ်
        BigDecimal generalExpense,
        BigDecimal totalCost,

        // ---- ဝင်ငွေ ----
        BigDecimal onlineSalesRevenue,
        BigDecimal offlineSalesRevenue,
        BigDecimal manureRevenue,
        BigDecimal totalRevenue,

        // ---- အမြတ် ----
        BigDecimal netProfit,
        // Profit as a percentage of cost. Null (not zero) when cost is zero,
        // because dividing by it has no meaning -- the UI shows "-".
        BigDecimal profitMarginPercent,

        // ---- ကြက်အရေအတွက် ----
        // Birds PURCHASED. Deliberately never mortality-adjusted: every cost
        // line above is priced against this figure, and a bird that died on
        // day 12 was still paid for and still ate feed. If this shrank as
        // birds died, the farmer's recorded expenses would silently shrink
        // with it and CostVarianceServiceImpl would stop comparing like with
        // like. Money is counted from here; birds are counted from
        // liveChickenCount below.
        Integer initialChickenCount,
        // initialChickenCount - liveChickenCount. Zero when nothing has died.
        Integer mortalityCount,
        // Birds still ALIVE, before any sale is deducted -- the latest daily
        // log's remaining count, resolved through LiveStockResolver so this
        // page cannot name a different flock size from the live-stock panel or
        // the medicine dosage sitting beside it. THIS is the figure any "how
        // many chickens does this batch have" display must read.
        Integer liveChickenCount,
        Integer soldOnlineCount,
        Integer soldOfflineCount,
        // Alive AND unsold: liveChickenCount - soldOnline - soldOffline.
        Integer remainingCount,
        boolean soldOut,

        // True only when the cost estimate is locked AND every bird is sold,
        // i.e. the figures above can't move any further.
        boolean complete,
        // Myanmar-language notes about what is still missing, shown above the
        // profit line so a provisional number is never mistaken for a final one.
        List<String> pendingNotes,

        // True once the farmer has clicked "စာရင်းချုပ်ရန်" on this batch. The
        // profit/variance sections stay revealed and every input on the page
        // loads read-only from this point on, on every reload -- not just the
        // tab that clicked the button.
        boolean costFinalized
) {
}
