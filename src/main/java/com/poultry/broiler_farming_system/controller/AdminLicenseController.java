package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.license.*;
// Explicit, even though the wildcard above already covers it.
//
// The wildcard is why a missing PendingLicenseCountResponse produced a runtime
// ClassNotFoundException rather than an editor error on a specific line: an
// on-demand import resolves nothing by itself, so the only complaint was at the
// usage site, and Eclipse compiled past it. Naming the type here means the
// import line itself fails to resolve the moment the class is absent, which is
// a far clearer signal than a bean-creation stack trace at startup.
import com.poultry.broiler_farming_system.dto.license.PendingLicenseCountResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.license.LicenseService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Admin licence verification and request review.
 *
 * <p>@PreAuthorize on the class rather than per method: a new endpoint added
 * here inherits the restriction instead of being unguarded until someone
 * notices. Confirm the role name matches SecurityConfig before deploying.
 */
@RestController
@RequestMapping("/api/v1/admin/licenses")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminLicenseController {

    private final LicenseService licenseService;

    @GetMapping
    public List<LicenseResponse> listAll() {
        return licenseService.listAll();
    }

    /**
     * Backs the sidebar's pending-verification badge, which every admin page
     * polls every 30 seconds.
     *
     * <p>A dedicated COUNT endpoint rather than letting the client size the
     * list from {@link #listAll()}: that call returns every licence in the
     * system and, via toResponse, issues per-row queries for allocated
     * capacity, farm count and pending-request flags. Fine once on the review
     * screen; ruinous on a timer, on every page, forever.
     *
     * <p>Deliberately counts SUBMISSIONS only. Pending renewals and capacity
     * changes have their own tabs and their own evidence; one merged number
     * would say "7 things to do" without saying which screen to open.
     */
    @GetMapping("/pending-count")
    public PendingLicenseCountResponse pendingCount() {
        return new PendingLicenseCountResponse(licenseService.countPendingForAdmin());
    }

    @GetMapping("/{licenseId}/history")
    public List<LicenseHistoryResponse> history(@AuthenticationPrincipal UserPrincipal principal,
                                                @PathVariable Long licenseId) {
        return licenseService.historyOf(principal.getId(), licenseId, true);
    }

    @PutMapping("/{licenseId}/verify")
    public LicenseResponse verify(@AuthenticationPrincipal UserPrincipal principal,
                                  @PathVariable Long licenseId) {
        return licenseService.verify(principal.getId(), licenseId);
    }

    @PutMapping("/{licenseId}/reject")
    public LicenseResponse reject(@AuthenticationPrincipal UserPrincipal principal,
                                  @PathVariable Long licenseId,
                                  @RequestBody Map<String, String> body) {
        return licenseService.reject(principal.getId(), licenseId, body.get("reason"));
    }

    @PutMapping("/{licenseId}/revoke")
    public LicenseResponse revoke(@AuthenticationPrincipal UserPrincipal principal,
                                  @PathVariable Long licenseId,
                                  @RequestBody Map<String, String> body) {
        return licenseService.revoke(principal.getId(), licenseId, body.get("reason"));
    }

    // ---- request queues ----------------------------------------------------

    @GetMapping("/renewals/pending")
    public List<LicenseRenewalRequestResponse> pendingRenewals() {
        return licenseService.listPendingRenewals();
    }

    @GetMapping("/capacity-changes/pending")
    public List<CapacityChangeRequestResponse> pendingCapacityChanges() {
        return licenseService.listPendingCapacityChanges();
    }

    @PutMapping("/renewals/{requestId}/review")
    public LicenseRenewalRequestResponse reviewRenewal(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long requestId,
            @RequestBody ReviewLicenseRequestRequest review) {
        return licenseService.reviewRenewal(principal.getId(), requestId, review);
    }

    @PutMapping("/capacity-changes/{requestId}/review")
    public CapacityChangeRequestResponse reviewCapacityChange(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long requestId,
            @RequestBody ReviewLicenseRequestRequest review) {
        return licenseService.reviewCapacityChange(principal.getId(), requestId, review);
    }

    /**
     * Approve a renewal and a capacity change as ONE decision: one transaction,
     * one history row (RENEWAL_AND_CAPACITY_CHANGE), one version bump.
     *
     * <p>Approving the two separately is still allowed and produces two rows,
     * which is equally honest. What this avoids is an admin approving both in
     * one sitting and the history implying capacity rode along on the renewal --
     * the exact thing the business rule forbids.
     */
    @PutMapping("/renewals/{renewalId}/review-with-capacity/{capacityId}")
    public LicenseResponse reviewTogether(@AuthenticationPrincipal UserPrincipal principal,
                                          @PathVariable Long renewalId,
                                          @PathVariable Long capacityId,
                                          @RequestBody(required = false) Map<String, String> body) {
        String note = body != null ? body.get("adminNote") : null;
        return licenseService.reviewRenewalWithCapacity(principal.getId(), renewalId, capacityId, note);
    }
}
