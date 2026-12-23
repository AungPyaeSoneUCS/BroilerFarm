package com.poultry.broiler_farming_system.dto.license;

import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;

import java.time.LocalDate;

/**
 * A licence as the UI needs it.
 *
 * <p>`status` is the EFFECTIVE status from LicenseGuard, not the stored column:
 * a farmer must never be shown ACTIVE for a licence that lapsed last night
 * because the sweep has not run. The stored value is not exposed at all -- if
 * the two ever disagree, only one of them is a fact.
 *
 * <p>allocatedCapacity / remainingCapacity are computed per request rather than
 * stored, so a farm registered a second ago is reflected immediately.
 *
 * <p>canStartNewBatch exists so the frontend does not have to re-implement the
 * expiry rule to decide whether to grey out a button. Duplicated client-side
 * rules drift from the server's, and the drift shows up as a button that
 * submits and then errors.
 *
 * <h2>Farmer identity fields</h2>
 *
 * <p>farmerId / farmerFullName / farmerUsername / farmerProfileImageUrl are here
 * for the ADMIN review screen, which lists every farmer's licences and is
 * useless without knowing whose licence each row is. They mirror the
 * userFullName / userUsername / userProfileImageUrl trio on
 * PaymentTransactionResponse so the two admin tables can render the same
 * "who submitted this" cell.
 *
 * <p>Harmless on the farmer-facing endpoints, which are already scoped to the
 * caller's own licences -- a farmer just sees their own name. Sending one
 * record shape to both audiences beats a second near-identical
 * AdminLicenseResponse that would have to be kept in step by hand.
 *
 * <p>COMPONENT ORDER IS LOAD-BEARING. LicenseServiceImpl.toResponse constructs
 * this positionally, and several adjacent components are String -- a
 * transposition compiles cleanly and only shows up as an address rendered where
 * the rejection reason belongs.
 */
public record LicenseResponse(
        Long id,

        /** Who holds this licence. Populated for farmer and admin views alike. */
        Long farmerId,
        String farmerFullName,
        String farmerUsername,
        String farmerProfileImageUrl,

        String licenseNo,
        String region,
        /** Detailed address within the region. Nullable. */
        String address,
        Integer capacity,
        Integer allocatedCapacity,
        Integer remainingCapacity,
        LocalDate issueDate,
        LocalDate expiryDate,
        long daysUntilExpiry,
        String documentUrl,
        LicenseStatus status,
        /**
         * Why an admin refused or withdrew this licence. Null in every other
         * state.
         *
         * <p>Safe to expose because every farmer-facing endpoint returning this
         * record is scoped to the caller's own licences. Withholding it was the
         * actual hazard: a farmer who cannot read the objection resubmits the
         * same document, and the admin rejects it a second time.
         *
         * <p>Written by BOTH reject() and revoke() server-side, so the UI
         * labels it by status rather than assuming "rejected".
         */
        String rejectionReason,
        Integer versionNo,
        boolean canStartNewBatch,
        boolean hasPendingRenewal,
        boolean hasPendingCapacityChange,
        int farmCount
) {
}
