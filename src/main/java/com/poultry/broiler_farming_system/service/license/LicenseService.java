// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/license/LicenseService.java

package com.poultry.broiler_farming_system.service.license;

import com.poultry.broiler_farming_system.dto.license.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Everything that reads or mutates a မွေးမြူရေး လိုင်စင်.
 *
 * <p>This is the ONLY class permitted to write {@code License.capacity},
 * {@code expiryDate}, {@code status} or {@code versionNo}. Every one of those
 * writes must append a {@link com.poultry.broiler_farming_system.entity.LicenseHistory}
 * row, and keeping the writes in one class is what makes that pairing
 * enforceable rather than a convention someone forgets.
 *
 * <p>Read-side expiry questions belong to
 * {@link com.poultry.broiler_farming_system.service.license.LicenseGuard},
 * not here.
 *
 * <h2>What a farmer can and cannot change</h2>
 *
 * <p>There is no delete, at any status, for anyone. Farms hang off a licence,
 * batches off farms, sales off batches -- that chain is the audit trail for
 * birds that physically existed.
 *
 * <p>There is no general-purpose update either. A VERIFIED licence changes only
 * through an admin-approved renewal ({@code expiryDate}) or capacity change
 * ({@code capacity}). The two farmer-driven in-place writes below,
 * {@link #updateDraft} and {@link #resubmit}, are confined to
 * PENDING_VERIFICATION and REJECTED respectively -- the two states in which no
 * farm can exist against the licence, so there is nothing downstream for an
 * edit to invalidate.
 */
public interface LicenseService {

    // ---- farmer ------------------------------------------------------------

    /**
     * Submit a new licence for verification.
     *
     * <p>Always lands in PENDING_VERIFICATION: {@link CreateLicenseRequest} has
     * no status field, so a client cannot declare its own licence usable.
     *
     * @param document the licence scan (PDF). Optional -- a farmer whose scan is
     *                 not ready is not blocked from recording the licence.
     *                 Mandatory on {@link #resubmit}, where a missing document
     *                 is the likeliest reason it was refused.
     */
    LicenseResponse create(Long farmerId, CreateLicenseRequest request, MultipartFile document);

    /**
     * Correct a submission the admin has not reviewed yet.
     *
     * <p>PENDING_VERIFICATION only. Still writes a CORRECTED history row: an
     * admin about to review the licence should be able to see that the farmer
     * revised the capacity twice before submitting, not just the final number.
     *
     * <p>{@code licenseNo} is not editable and is not even present on
     * {@link UpdateLicenseDraftRequest} -- if the farmer typed the wrong number
     * they have described a different document, and the honest fix is a new
     * submission rather than a rename of this row.
     *
     * @throws com.poultry.broiler_farming_system.exception.InvalidRequestStateException
     *         if the licence is in any other state
     */
    LicenseResponse updateDraft(Long farmerId, Long licenseId,
                                UpdateLicenseDraftRequest request, MultipartFile document);

    /**
     * Fix a REJECTED licence and send it back for verification.
     *
     * <p>REUSES the rejected row rather than inserting a second one, so
     * {@code uk_licenses_license_no} stays intact and one real-world document
     * keeps one history. Without this method the farmer is simply stuck: their
     * own rejected row holds the licence number, so {@link #create} fails the
     * uniqueness check and LicenseStatus.REJECTED's documented "farmer must
     * re-submit" has no route.
     *
     * <p>The REJECTED row and its reason stay in the history below the new
     * RESUBMITTED row, so a reviewer can see this document was already turned
     * down once and why.
     *
     * <p>REVOKED is deliberately NOT resubmittable -- that licence was withdrawn
     * by the authority, and the farmer needs the authority rather than a form.
     *
     * @param document mandatory here. A missing or unreadable scan is the
     *                 likeliest cause of a rejection, and accepting a
     *                 resubmission with no new file mostly buys a second one.
     * @throws com.poultry.broiler_farming_system.exception.InvalidRequestStateException
     *         if the licence is not REJECTED
     */
    LicenseResponse resubmit(Long farmerId, Long licenseId,
                             UpdateLicenseDraftRequest request, MultipartFile document);

    List<LicenseResponse> listMine(Long farmerId);

    LicenseResponse getMine(Long farmerId, Long licenseId);

    List<LicenseHistoryResponse> historyOf(Long callerId, Long licenseId, boolean isAdmin);

    /**
     * File a renewal.
     *
     * <p>Explicitly permitted while the licence is already EXPIRED -- blocking
     * it would leave a lapsed farmer with no route back into compliance, which
     * is the opposite of what the expiry rule is for.
     *
     * <p>The document is stored against the REQUEST, not the licence. The
     * licence's own documentUrl is only overwritten when an admin approves.
     */
    LicenseRenewalRequestResponse submitRenewal(Long farmerId, CreateLicenseRenewalRequest request,
                                                MultipartFile document);

    CapacityChangeRequestResponse submitCapacityChange(Long farmerId, CreateCapacityChangeRequest request);

    List<LicenseRenewalRequestResponse> listMyRenewals(Long farmerId);

    List<CapacityChangeRequestResponse> listMyCapacityChanges(Long farmerId);

    // ---- admin -------------------------------------------------------------

    List<LicenseResponse> listAll();

    /**
     * How many licences are sitting in PENDING_VERIFICATION.
     *
     * <p>Backs the sidebar badge, which every admin page polls every 30
     * seconds. Kept separate from {@link #listAll()} on purpose: that method's
     * mapper issues per-row queries for allocated capacity, farm count and
     * pending-request flags. Acceptable once, on the review screen; ruinous on
     * a timer across every admin page.
     *
     * <p>This is also the "a new licence request came in" signal. Counting live
     * rows rather than writing a notification at submission time means it
     * cannot double-count a resubmission, cannot go stale if an insert fails,
     * and returns to zero the moment the last licence is reviewed.
     */
    long countPendingForAdmin();

    LicenseResponse verify(Long adminId, Long licenseId);

    LicenseResponse reject(Long adminId, Long licenseId, String reason);

    LicenseResponse revoke(Long adminId, Long licenseId, String reason);

    List<LicenseRenewalRequestResponse> listPendingRenewals();

    List<CapacityChangeRequestResponse> listPendingCapacityChanges();

    LicenseRenewalRequestResponse reviewRenewal(Long adminId, Long requestId, ReviewLicenseRequestRequest review);

    CapacityChangeRequestResponse reviewCapacityChange(Long adminId, Long requestId, ReviewLicenseRequestRequest review);

    /**
     * Approve a renewal and a capacity change together, in one transaction and
     * one history row (action RENEWAL_AND_CAPACITY_CHANGE, one version bump).
     *
     * <p>Exists so that the combined action is honestly recorded. Approving the
     * two separately is allowed and produces two rows -- which is also honest,
     * because that is what happened. What this avoids is an admin approving
     * both in the same sitting and the history implying capacity rode along on
     * the renewal.
     */
    LicenseResponse reviewRenewalWithCapacity(Long adminId, Long renewalRequestId,
                                              Long capacityRequestId, String adminNote);
}
