package com.poultry.broiler_farming_system.entity.enums;

/**
 * Lifecycle of a မွေးမြူရေး လိုင်စင်.
 *
 * <p>Stored on the licence row for admin filtering, but NEVER trusted as the
 * answer to "is this licence usable right now" -- LicenseGuard.effectiveStatus()
 * recomputes ACTIVE vs EXPIRED from expiry_date against the current date, so a
 * decision never depends on the nightly sweep having run.
 */
public enum LicenseStatus {

    /** Submitted with a document; an admin has not reviewed it yet. */
    PENDING_VERIFICATION,

    /** Verified and within its expiry date. The only state that permits new commitments. */
    ACTIVE,

    /**
     * Past expiry_date. Blocks new farms, new batches and premium payments --
     * but NOT the sale of birds from a batch already running. See LicenseGuard.
     */
    EXPIRED,

    /** Admin refused the submitted document. Farmer must re-submit. */
    REJECTED,

    /** Withdrawn by the authority or the admin before expiry. Not renewable. */
    REVOKED
}
