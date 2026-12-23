package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.variance.VarianceReportResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.variance.CostVarianceService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * ခန့်မှန်းချက်နှင့် အမှန်တကယ် ကုန်ကျစရိတ် နှိုင်းယှဉ်ချက် -- the estimate vs
 * actual variance report and the smart over-budget warning built on it.
 *
 * <p>Ownership is enforced inside the service against the caller's own
 * principal, the same way BatchProfitController delegates it.
 */
@RestController
@RequestMapping("/api/v1/batches")
@RequiredArgsConstructor
public class CostVarianceController {

    private final CostVarianceService costVarianceService;

    // The full comparison table for one batch. Opening it is also what raises
    // the (once-per-batch) notification when the batch is over threshold.
    @GetMapping("/{batchId}/variance-report")
    public VarianceReportResponse report(@AuthenticationPrincipal UserPrincipal principal,
                                         @PathVariable Long batchId) {
        return costVarianceService.report(principal.getId(), batchId);
    }

    // Backs the dashboard alert: only the caller's still-running batches that
    // are currently over threshold. A literal path segment, so it is matched
    // ahead of the "/{batchId}/..." templates rather than competing with them.
    @GetMapping("/variance-warnings")
    public List<VarianceReportResponse> activeWarnings(@AuthenticationPrincipal UserPrincipal principal) {
        return costVarianceService.activeWarnings(principal.getId());
    }
}
