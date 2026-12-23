package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.marketplace.AdminBuyRequestResponse;
import com.poultry.broiler_farming_system.dto.marketplace.AdminSalesPostResponse;
import com.poultry.broiler_farming_system.dto.marketplace.PendingPostsFeedResponse;
import com.poultry.broiler_farming_system.dto.marketplace.RejectPostRequest;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.marketplace.BuyRequestService;
import com.poultry.broiler_farming_system.service.marketplace.SalesPostService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Admin-only moderation view over the marketplace (sales posts + buy
// requests). Access is restricted to ROLE_ADMIN by the existing
// "/api/v1/admin/**" rule in SecurityConfig. Farmer-facing create/list stays
// on SalesPostController/BuyRequestController.
//
// NEW: the old pay-to-post fee gate has been removed. Every new post lands
// PENDING and only appears in the public feed after an admin explicitly
// Accepts it here -- see approveSalesPost/rejectSalesPost and their
// buy-request equivalents.
@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminMarketplaceController {

    // Default preview size for the admin dashboard's pending-posts panel --
    // it shows just the newest couple and links to the Posts page for the rest.
    private static final int DEFAULT_DASHBOARD_LIMIT = 2;

    private final SalesPostService salesPostService;
    private final BuyRequestService buyRequestService;

    // ---- Dashboard preview ------------------------------------------------

    // Both post kinds still awaiting a decision, newest first, each capped at
    // ?limit= (2 by default), plus the combined pending count for "View all".
    @GetMapping("/pending-posts")
    public PendingPostsFeedResponse listPendingPostsFeed(
            @RequestParam(defaultValue = "" + DEFAULT_DASHBOARD_LIMIT) int limit) {
        return new PendingPostsFeedResponse(
                salesPostService.listRecentPendingForAdmin(limit),
                buyRequestService.listRecentPendingForAdmin(limit),
                salesPostService.countPendingForAdmin() + buyRequestService.countPendingForAdmin());
    }

    // ---- Sales posts ----------------------------------------------------

    @GetMapping("/sales-posts")
    public List<AdminSalesPostResponse> listSalesPosts() {
        return salesPostService.listAllForAdmin();
    }

    // NEW: the moderation queue -- pending posts only, oldest first.
    @GetMapping("/sales-posts/pending")
    public List<AdminSalesPostResponse> listPendingSalesPosts() {
        return salesPostService.listPendingForAdmin();
    }

    // NEW: "Accept" -- makes the post visible in the public marketplace.
    @PostMapping("/sales-posts/{postId}/approve")
    public AdminSalesPostResponse approveSalesPost(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long postId) {
        return salesPostService.approve(principal.getId(), postId);
    }

    // NEW: e.g. { "reason": "ဓာတ်ပုံမရှင်းလင်းပါ" } (reason is optional)
    @PostMapping("/sales-posts/{postId}/reject")
    public AdminSalesPostResponse rejectSalesPost(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long postId,
            @RequestBody(required = false) RejectPostRequest request) {
        return salesPostService.reject(principal.getId(), postId, request);
    }

    @DeleteMapping("/sales-posts/{postId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSalesPost(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long postId,
            @RequestParam(required = false) String reason) {
        salesPostService.deleteByAdmin(principal.getId(), postId, reason);
    }

    // ---- Buy requests -----------------------------------------------------

    @GetMapping("/buy-requests")
    public List<AdminBuyRequestResponse> listBuyRequests() {
        return buyRequestService.listAllForAdmin();
    }

    // NEW: the moderation queue -- pending requests only, oldest first.
    @GetMapping("/buy-requests/pending")
    public List<AdminBuyRequestResponse> listPendingBuyRequests() {
        return buyRequestService.listPendingForAdmin();
    }

    // NEW: "Accept" -- makes the request visible in the public marketplace.
    @PostMapping("/buy-requests/{requestId}/approve")
    public AdminBuyRequestResponse approveBuyRequest(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long requestId) {
        return buyRequestService.approve(principal.getId(), requestId);
    }

    @PostMapping("/buy-requests/{requestId}/reject")
    public AdminBuyRequestResponse rejectBuyRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long requestId,
            @RequestBody(required = false) RejectPostRequest request) {
        return buyRequestService.reject(principal.getId(), requestId, request);
    }

    @DeleteMapping("/buy-requests/{requestId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBuyRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long requestId,
            @RequestParam(required = false) String reason) {
        buyRequestService.deleteByAdmin(principal.getId(), requestId, reason);
    }
}
