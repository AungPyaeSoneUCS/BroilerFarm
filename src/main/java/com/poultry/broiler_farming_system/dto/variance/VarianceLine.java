package com.poultry.broiler_farming_system.dto.variance;

import java.math.BigDecimal;

/**
 * One row of the variance table: what was budgeted, what was actually spent,
 * and the gap between them.
 *
 * @param variance        actual - estimated. Positive means over budget.
 * @param variancePercent the gap as a percentage of the estimate, or NULL when
 *                        the estimate is zero. Null rather than 0 or 100:
 *                        spending money you never budgeted for has no
 *                        meaningful percentage, and printing "100%" for it
 *                        would understate a line that is infinitely over.
 * @param overBudget      true when actual exceeds estimated, so the UI does not
 *                        have to re-derive the sign.
 */
public record VarianceLine(
        String label,
        BigDecimal estimatedCost,
        BigDecimal actualCost,
        BigDecimal variance,
        BigDecimal variancePercent,
        boolean overBudget,
        // True for costs that were never in the estimate at all (အထွေထွေ
        // ကုန်ကျစရိတ်, recorded medicine usage) -- they have no budget to be
        // compared against, only to be added to the actual side.
        boolean unbudgeted
) {
}
