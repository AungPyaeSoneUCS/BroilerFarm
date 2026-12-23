package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateBuyRequestRequest;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.marketplace.BuyRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/buy-requests")
@RequiredArgsConstructor
public class BuyRequestController {

    private final BuyRequestService buyRequestService;

    // multipart/form-data: title, description, quantity, location fields +
    // an optional "photo" image file part -- location and contactPhone are
    // required fields (see BuyRequestServiceImpl.createRequest). Always
    // lands as PENDING now -- only visible to other users once an Admin
    // approves it.
    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public BuyRequestResponse create(
            @AuthenticationPrincipal UserPrincipal principal,
            @ModelAttribute CreateBuyRequestRequest request,
            @RequestParam(value = "photo", required = false) MultipartFile photo) {
        return buyRequestService.createRequest(principal.getId(), request, photo);
    }

    // Public marketplace feed -- APPROVED requests only.
    @GetMapping
    public List<BuyRequestResponse> list() {
        return buyRequestService.listRequests();
    }

    // NEW: the caller's own requests (any status).
    @GetMapping("/me")
    public List<BuyRequestResponse> listMine(@AuthenticationPrincipal UserPrincipal principal) {
        return buyRequestService.listMine(principal.getId());
    }

    // NEW: buyer marks their own APPROVED + OPEN demand as FULFILLED once a
    // deal is done. It then drops out of the public feed and stops taking
    // offers. Owner-only (enforced in the service).
    @PatchMapping("/{id}/fulfill")
    public BuyRequestResponse markFulfilled(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return buyRequestService.markFulfilled(principal.getId(), id);
    }
}