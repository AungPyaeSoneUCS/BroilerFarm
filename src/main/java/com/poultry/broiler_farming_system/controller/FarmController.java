package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.batch.FarmLiveStockResponse;
import com.poultry.broiler_farming_system.dto.farm.CreateFarmRequest;
import com.poultry.broiler_farming_system.dto.farm.FarmResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.farm.FarmService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/farms")
@RequiredArgsConstructor
public class FarmController {

    private final FarmService farmService;

    /**
     * The caller's farms, unpaged. Still the endpoint the My Farms page uses to
     * compute its four summary tiles (total / running / awaiting / finished),
     * which are counts over every farm the farmer owns, not just one page.
     */
    @GetMapping
    public List<FarmResponse> listMyFarms(@AuthenticationPrincipal UserPrincipal principal) {
        return farmService.listMyFarms(principal.getId());
    }

    /**
     * One page of the caller's farms, 6 per page by default — backs the My
     * Farms grid.
     *
     * Added as a separate path rather than changing the response type of
     * GET /api/v1/farms above, so the unpaged view stays available for the
     * summary tiles. Returns a Spring Data Page envelope (content /
     * totalElements / totalPages / number / size), which is what the shared
     * front-end pager reads in its "server mode" — see
     * admin-pagination.js#renderPage.
     */
    @GetMapping("/page")
    public Page<FarmResponse> listMyFarmsPaged(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        return farmService.listMyFarms(principal.getId(), page, size);
    }

    // Only farms with a batch currently running, each carrying only its ACTIVE
    // batches. For pickers that must not offer finished runs -- kept as a
    // separate endpoint rather than a ?activeOnly= flag on the one above so
    // existing callers that genuinely want the full history are untouched.
    @GetMapping("/active")
    public List<FarmResponse> listMyActiveFarms(@AuthenticationPrincipal UserPrincipal principal) {
        return farmService.listMyActiveFarms(principal.getId());
    }

    // ကျန်ရှိ ကြက်ကောင်ရေ across this farm's running batches.
    @GetMapping("/{farmId}/live-stock")
    public FarmLiveStockResponse getLiveStock(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long farmId) {
        return farmService.getLiveStock(principal.getId(), farmId);
    }

    // Creates the farm and its batch #1. farmerId is the authenticated caller.
    // e.g. { "farmName": "Coop A", "initialChickenCount": 500 }
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FarmResponse createFarm(
            @AuthenticationPrincipal UserPrincipal principal, @RequestBody CreateFarmRequest request) {
        return farmService.createFarm(principal.getId(), request);
    }

    // Starts the next sequential batch run on an existing farm (batch 2, 3...).
    @PostMapping("/{farmId}/new-batch")
    @ResponseStatus(HttpStatus.CREATED)
    public FarmResponse startNextBatch(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long farmId) {
        return farmService.startNextBatch(principal.getId(), farmId);
    }
}
