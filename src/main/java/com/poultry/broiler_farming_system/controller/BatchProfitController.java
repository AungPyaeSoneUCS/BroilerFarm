package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.profit.BatchProfitAnalysisResponse;
import com.poultry.broiler_farming_system.dto.profit.ManureRevenueRequest;
import com.poultry.broiler_farming_system.dto.profit.ManureRevenueResponse;
import com.poultry.broiler_farming_system.dto.profit.OfflineSaleRequest;
import com.poultry.broiler_farming_system.dto.profit.OfflineSaleResponse;
import com.poultry.broiler_farming_system.dto.profit.OnlineSaleResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.profit.BatchProfitService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// ဝင်ငွေနှင့် အမြတ် for one batch. Ownership is checked in the service against
// the caller's own principal on every method.
@RestController
@RequestMapping("/api/v1/batches/{batchId}")
@RequiredArgsConstructor
public class BatchProfitController {

    private final BatchProfitService batchProfitService;

    // ကုန်ကျစရိတ်၊ ဝင်ငွေနှင့် အမြတ် -- the whole analysis in one call.
    @GetMapping("/profit-analysis")
    public BatchProfitAnalysisResponse analyse(@AuthenticationPrincipal UserPrincipal principal,
                                               @PathVariable Long batchId) {
        return batchProfitService.analyse(principal.getId(), batchId);
    }

    // စာရင်းချုပ်ရန် -- one-way; reveals section 4/5 permanently and locks
    // every input on the page from this point on.
    @PutMapping("/finalize-cost")
    public BatchProfitAnalysisResponse finalizeCost(@AuthenticationPrincipal UserPrincipal principal,
                                                    @PathVariable Long batchId) {
        return batchProfitService.finalizeCost(principal.getId(), batchId);
    }

    // ---- ခြံမှ တိုက်ရိုက် ရောင်းချမှု ----

    @GetMapping("/offline-sales")
    public List<OfflineSaleResponse> listOfflineSales(@AuthenticationPrincipal UserPrincipal principal,
                                                      @PathVariable Long batchId) {
        return batchProfitService.listOfflineSales(principal.getId(), batchId);
    }

    @PostMapping("/offline-sales")
    @ResponseStatus(HttpStatus.CREATED)
    public OfflineSaleResponse addOfflineSale(@AuthenticationPrincipal UserPrincipal principal,
                                              @PathVariable Long batchId,
                                              @RequestBody OfflineSaleRequest request) {
        return batchProfitService.addOfflineSale(principal.getId(), batchId, request);
    }

    // batchId is present for URL symmetry; the sale's own batch is what the
    // service authorises against, so a mismatched pair cannot grant access.
    @DeleteMapping("/offline-sales/{saleId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOfflineSale(@AuthenticationPrincipal UserPrincipal principal,
                                  @PathVariable Long batchId,
                                  @PathVariable Long saleId) {
        batchProfitService.deleteOfflineSale(principal.getId(), saleId);
    }

    // ---- အွန်လိုင်း ရောင်းချမှု ----

    @GetMapping("/online-sales")
    public List<OnlineSaleResponse> listOnlineSales(@AuthenticationPrincipal UserPrincipal principal,
                                                     @PathVariable Long batchId) {
        return batchProfitService.listOnlineSales(principal.getId(), batchId);
    }

    // ---- ကြက်ချေး ရောင်းရငွေ ----

    @GetMapping("/manure-revenue")
    public ManureRevenueResponse getManureRevenue(@AuthenticationPrincipal UserPrincipal principal,
                                                  @PathVariable Long batchId) {
        return batchProfitService.getManureRevenue(principal.getId(), batchId);
    }

    // PUT, not POST: at most one manure row exists per batch, and sending the
    // form twice must not create a second one.
    @PutMapping("/manure-revenue")
    public ManureRevenueResponse saveManureRevenue(@AuthenticationPrincipal UserPrincipal principal,
                                                   @PathVariable Long batchId,
                                                   @RequestBody ManureRevenueRequest request) {
        return batchProfitService.saveManureRevenue(principal.getId(), batchId, request);
    }
}
