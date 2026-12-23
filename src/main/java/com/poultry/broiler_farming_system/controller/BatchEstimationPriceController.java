package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.estimation.BatchEstimationResponse;
import com.poultry.broiler_farming_system.dto.estimation.SaveBatchEstimationRequest;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.estimation.BatchEstimationPriceService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/batches/{batchId}/estimation-prices")
@RequiredArgsConstructor
public class BatchEstimationPriceController {

    private final BatchEstimationPriceService batchEstimationPriceService;
    @GetMapping
    public BatchEstimationResponse getEstimation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long batchId) {
        return batchEstimationPriceService.getEstimation(batchId, principal.getId());
    }

    // Adjust an already-locked estimate's feed bag / medicine bottle prices.
    // Never creates one -- see BatchEstimationPriceServiceImpl.updateEstimation.
    @PutMapping
    public BatchEstimationResponse updateEstimation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long batchId,
            @RequestBody SaveBatchEstimationRequest request) {
        return batchEstimationPriceService.updateEstimation(batchId, principal.getId(), request);
    }

    @PutMapping("/lock")
    public BatchEstimationResponse lockEstimation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long batchId) {
        return batchEstimationPriceService.lockEstimation(batchId, principal.getId());
    }
    // The voucher is NOT served from here any more.
    //
    // It used to be GET /api/v1/batches/{batchId}/estimation-prices/voucher,
    // streaming a Thymeleaf-rendered PDF. Two things were wrong with that:
    // the template it named (reports/estimation-voucher) never existed, which
    // is the 500 you hit; and even with the template in place, openhtmltopdf
    // cannot shape Myanmar script, so a voucher whose every label is Myanmar
    // would have rendered with glyphs in the wrong visual order.
    //
    // The voucher is now a normal JSP page the farmer prints from their own
    // browser (Chrome's Save-as-PDF ships HarfBuzz and shapes Myanmar
    // correctly):
    //
    //     GET /farmer/estimation-voucher?batchId={id}   -> FarmerViewController
    //
    // Left as a comment rather than deleted silently, because an endpoint that
    // vanishes from a REST controller with no trace is the kind of thing that
    // gets re-added by the next person who greps for "voucher".
}
