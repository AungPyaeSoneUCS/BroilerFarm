package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.license.*;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.license.LicenseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Farmer-facing licence endpoints. Every method is scoped to the caller's own
 * licences -- the service re-checks ownership rather than trusting a path id,
 * and answers "not found" rather than "forbidden" for someone else's licence so
 * the response does not confirm it exists.
 *
 * <p>Admin-wide listing and review live on AdminLicenseController.
 *
 * <h2>Why some endpoints are multipart and one is not</h2>
 *
 * <p>Create, update, resubmit and renewal all carry a licence photo, and a
 * request cannot mix a JSON body with a file part -- so those take
 * {@code @ModelAttribute} + {@code MultipartFile}, matching
 * MarketplaceOrderController. Capacity changes carry no file and stay JSON.
 *
 * <h2>What is deliberately absent</h2>
 *
 * <p>There is no DELETE at any status. Farms hang off a licence, batches hang
 * off farms, and sales hang off batches -- that chain is the audit trail for
 * birds that physically existed, and it must not become unreachable because a
 * farmer tidied up their profile page.
 *
 * <p>There is no general-purpose PUT either. The one below is confined to
 * PENDING_VERIFICATION. Once verified, expiryDate moves only through an
 * approved renewal and capacity only through an approved capacity change, each
 * of which appends a LicenseHistory row -- see LicenseService.
 */
@RestController
@RequestMapping("/api/v1/licenses")
@RequiredArgsConstructor
public class LicenseController {

    private final LicenseService licenseService;

    /**
     * Submit a new licence. Always lands in PENDING_VERIFICATION regardless of
     * what the client sends -- CreateLicenseRequest has no status field.
     *
     * <p>The document part is optional here so a farmer whose scan is not ready
     * is not blocked from recording the licence; the service warns rather than
     * refuses. It is NOT optional on {@link #resubmit}, where a missing or
     * unreadable document is the likeliest reason the licence was refused in
     * the first place.
     */
    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public LicenseResponse create(
            @AuthenticationPrincipal UserPrincipal principal,
            @ModelAttribute CreateLicenseRequest request,
            @RequestParam(value = "document", required = false) MultipartFile document) {
        return licenseService.create(principal.getId(), request, document);
    }

    /**
     * Correct a submission the admin has not looked at yet.
     *
     * <p>PENDING_VERIFICATION only -- the service throws
     * InvalidRequestStateException otherwise. This is safe precisely because no
     * farm can be registered against an unverified licence, so there is no
     * downstream commitment for the edit to invalidate. The moment an admin
     * decides anything, this door closes and the request workflows take over.
     */
    @PutMapping(value = "/{licenseId}", consumes = "multipart/form-data")
    public LicenseResponse updateDraft(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long licenseId,
            @ModelAttribute UpdateLicenseDraftRequest request,
            @RequestParam(value = "document", required = false) MultipartFile document) {
        return licenseService.updateDraft(principal.getId(), licenseId, request, document);
    }

    /**
     * Fix a REJECTED licence and send it back for verification.
     *
     * <p>POST rather than PUT, and a named sub-resource rather than a second
     * PUT body flag, because this is a state transition (REJECTED ->
     * PENDING_VERIFICATION) and not an idempotent overwrite: calling it twice
     * writes two history rows describing two separate resubmissions, which is
     * what actually happened.
     *
     * <p>Reuses the existing row rather than creating a second one. Without
     * this endpoint the farmer is simply stuck -- their own rejected row holds
     * the licence number, so create() fails the uniqueness check and the
     * documented "farmer must re-submit" has no route.
     */
    @PostMapping(value = "/{licenseId}/resubmit", consumes = "multipart/form-data")
    public LicenseResponse resubmit(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long licenseId,
            @ModelAttribute UpdateLicenseDraftRequest request,
            @RequestParam("document") MultipartFile document) {
        return licenseService.resubmit(principal.getId(), licenseId, request, document);
    }

    @GetMapping("/me")
    public List<LicenseResponse> listMine(@AuthenticationPrincipal UserPrincipal principal) {
        return licenseService.listMine(principal.getId());
    }

    @GetMapping("/{licenseId}")
    public LicenseResponse getOne(@AuthenticationPrincipal UserPrincipal principal,
                                  @PathVariable Long licenseId) {
        return licenseService.getMine(principal.getId(), licenseId);
    }

    @GetMapping("/{licenseId}/history")
    public List<LicenseHistoryResponse> history(@AuthenticationPrincipal UserPrincipal principal,
                                                @PathVariable Long licenseId) {
        return licenseService.historyOf(principal.getId(), licenseId, false);
    }

    // ---- renewal -----------------------------------------------------------

    /**
     * Permitted while the licence is EXPIRED. That is the documented route back
     * into compliance; blocking it would make the expiry rule a trap with no
     * exit.
     */
    @PostMapping(value = "/renewals", consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public LicenseRenewalRequestResponse submitRenewal(
            @AuthenticationPrincipal UserPrincipal principal,
            @ModelAttribute CreateLicenseRenewalRequest request,
            @RequestParam(value = "document", required = false) MultipartFile document) {
        return licenseService.submitRenewal(principal.getId(), request, document);
    }

    @GetMapping("/renewals/me")
    public List<LicenseRenewalRequestResponse> myRenewals(@AuthenticationPrincipal UserPrincipal principal) {
        return licenseService.listMyRenewals(principal.getId());
    }

    // ---- capacity change ---------------------------------------------------

    // Stays JSON: no file is involved, so there is nothing to gain from
    // multipart and something to lose -- @RequestBody validation messages are
    // clearer than form-binding ones.
    @PostMapping("/capacity-changes")
    @ResponseStatus(HttpStatus.CREATED)
    public CapacityChangeRequestResponse submitCapacityChange(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody CreateCapacityChangeRequest request) {
        return licenseService.submitCapacityChange(principal.getId(), request);
    }

    @GetMapping("/capacity-changes/me")
    public List<CapacityChangeRequestResponse> myCapacityChanges(@AuthenticationPrincipal UserPrincipal principal) {
        return licenseService.listMyCapacityChanges(principal.getId());
    }
}
