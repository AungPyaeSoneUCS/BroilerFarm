package com.poultry.broiler_farming_system.dto.variance;

import java.math.BigDecimal;
import java.util.List;

/**
 * ခန့်မှန်းချက်နှင့် အမှန်တကယ် ကုန်ကျစရိတ် နှိုင်းယှဉ်ချက် -- the estimate vs
 * actual comparison for one batch.
 *
 * <p>Every monetary field is non-null. {@code totalVariancePercent} is null
 * only when there is no estimate to compare against at all.
 */
public record VarianceReportResponse(
        Long batchId,
        String batchName,
        // False when the batch has no locked estimate -- there is nothing to
        // compare, and the UI says so instead of rendering a table of zeros.
        boolean hasEstimate,

        List<VarianceLine> lines,

        BigDecimal totalEstimatedCost,
        BigDecimal totalActualCost,
        BigDecimal totalVariance,
        BigDecimal totalVariancePercent,
        boolean overBudget,

        // ---- Smart warning ----
        // The admin-configured trigger point, echoed so the UI can say
        // "threshold was N%" rather than hard-coding it.
        BigDecimal warningThresholdPercent,
        boolean warningTriggered,
        String warningMessageMy
) {
}
