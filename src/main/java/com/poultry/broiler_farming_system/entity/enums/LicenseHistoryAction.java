package com.poultry.broiler_farming_system.entity.enums;

/**
 * What produced a license_history row.
 *
 * <p>RENEWAL and CAPACITY_CHANGE are separate because the business rule is that
 * renewing never changes capacity. RENEWAL_AND_CAPACITY_CHANGE exists only for
 * the case where both requests were approved together, and is written by the
 * service when it detects that pairing -- it is a description of what happened,
 * never a shortcut a farmer can request directly.
 *
 * <p>CORRECTED and RESUBMITTED are the only two actions a FARMER can cause on
 * an existing row. Both are confined to states where no farm can exist against
 * the licence, which is the whole reason an in-place write is defensible there:
 * there is no downstream commitment for the change to invalidate.
 */
public enum LicenseHistoryAction {

    /** Version 1: the licence as first submitted. */
    ORIGINAL,

    /**
     * Farmer fixed their own submission before any admin reviewed it.
     * PENDING_VERIFICATION only.
     */
    CORRECTED,

    /**
     * Farmer resubmitted a REJECTED licence with corrected details and a new
     * document, sending it back to PENDING_VERIFICATION.
     *
     * <p>Distinct from CORRECTED so the history shows an admin that this
     * document was already turned down once and why -- the REJECTED row
     * immediately below carries the reason. Collapsing the two would let a
     * rejection quietly disappear behind a routine-looking edit.
     */
    RESUBMITTED,

    /** expiry_date extended. Capacity unchanged, by definition. */
    RENEWAL,

    /** capacity changed by an approved change request. Expiry unchanged. */
    CAPACITY_CHANGE,

    /** Both approved in one admin action. */
    RENEWAL_AND_CAPACITY_CHANGE,

    /** Admin verified a PENDING_VERIFICATION licence. */
    VERIFIED,

    /** Admin rejected the submitted document. */
    REJECTED,

    /** Withdrawn before expiry. */
    REVOKED,

    /** Written by the nightly sweep when it flips a lapsed licence to EXPIRED. */
    EXPIRED
}
