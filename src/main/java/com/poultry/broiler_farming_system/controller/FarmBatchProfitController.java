package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.profit.BatchProfitSummaryResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.profit.BatchProfitService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Batch-wise အမြတ် for one ကြက်ခြံ, paged for the inventory page's batch grid.
 *
 * <p>Kept separate from {@link FarmController} (farm lifecycle) and
 * {@link BatchProfitController} (one batch's full detail) for the same reason
 * those two are separate from each other: this is a farm-scoped read of a
 * batch-scoped concern, and it owns neither resource.
 *
 * <p>Ownership of the farm is verified in the service on every call.
 */
@RestController
@RequestMapping("/api/v1/farms/{farmId}")
@RequiredArgsConstructor
public class FarmBatchProfitController {

    private final BatchProfitService batchProfitService;

    /**
     * Six per page, matching the inventory grid's 3-column x 2-row layout. The
     * client may override {@code size}, but the default is what the page is
     * designed around, so the grid never renders a ragged final row on a
     * first load.
     *
     * <p>Newest run first ({@code batchNumber} descending): a farmer opening
     * the page is almost always looking at the run they are in now, not
     * batch 1 from three cycles ago.
     */
    @GetMapping("/batch-profits")
    public Page<BatchProfitSummaryResponse> listBatchProfits(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long farmId,
            @PageableDefault(size = 6, sort = "batchNumber", direction = Sort.Direction.DESC) Pageable pageable) {
        return batchProfitService.listFarmBatchProfits(principal.getId(), farmId, pageable);
    }
}
