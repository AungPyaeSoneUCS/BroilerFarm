package com.poultry.broiler_farming_system.service.variance;

import com.poultry.broiler_farming_system.dto.variance.VarianceReportResponse;

import java.util.List;

/**
 * ခန့်မှန်းချက်နှင့် အမှန်တကယ် နှိုင်းယှဉ်ချက် -- estimate vs actual, plus the
 * smart over-budget warning built on top of it.
 *
 * <p>The comparison isolates <b>price</b> movement. Both sides are costed with
 * the same bag/bottle quantities (those come from the admin's ratios and were
 * never part of what the farmer locked in), so a line's variance is exactly
 * "what I budgeted per bag" against "what I actually paid per bag" -- not an
 * artefact of the ratio table changing underneath the batch.
 *
 * <p>Costs the estimate never covered -- အထွေထွေ ကုန်ကျစရိတ် and the medicine
 * the system recorded as actually used -- are reported as separate unbudgeted
 * lines. They have no percentage of their own but do count toward the total
 * actual, which is what makes the headline variance honest.
 */
public interface CostVarianceService {

    VarianceReportResponse report(Long callerId, Long batchId);

    /**
     * Reports for every batch of the caller's that is currently over the
     * warning threshold, newest batch first. Backs the dashboard alert.
     */
    List<VarianceReportResponse> activeWarnings(Long callerId);
}
