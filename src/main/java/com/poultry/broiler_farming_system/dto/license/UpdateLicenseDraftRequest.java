// DESTINATION: src/main/java/com/poultry/broiler_farming_system/dto/license/UpdateLicenseDraftRequest.java
//
// THIS IS THE FILE THAT WAS MISSING AND CAUSED THE STARTUP FAILURE.
// The directory is dto/license/ -- the same folder as CreateLicenseRequest.java
// and LicenseResponse.java. Delete this comment block after saving if you like;
// it is not part of the class.

package com.poultry.broiler_farming_system.dto.license;

import java.time.LocalDate;

/**
 * The set of licence fields a farmer may set while no admin decision stands
 * against the row.
 *
 * <p>Used by BOTH {@code PUT /api/v1/licenses/{id}} (correcting a typo while
 * PENDING_VERIFICATION) and {@code POST /api/v1/licenses/{id}/resubmit}
 * (fixing a REJECTED licence). One record rather than two identical ones: the
 * editable field set is the same question in both cases -- "what may a farmer
 * state about a licence nobody has approved?" -- and two copies would drift the
 * first time that answer changed. The two endpoints differ in which status they
 * accept and what they do afterwards, not in what may be sent.
 *
 * <p><strong>No licenseNo field, deliberately.</strong> It is the unique key and
 * the identity of a government document. If the farmer typed the wrong number
 * they have described a different licence, and the honest fix is a new
 * submission, not a rename of this row. Leaving the field off the record means
 * a hand-crafted request cannot do it either -- the lock does not depend on the
 * disabled attribute in the JSP.
 *
 * <p>No status field and no documentUrl, for the same reasons as
 * {@link CreateLicenseRequest}. The replacement photo arrives as a separate
 * multipart file part.
 */
public record UpdateLicenseDraftRequest(
        String region,
        String address,
        Integer capacity,
        LocalDate issueDate,
        LocalDate expiryDate
) {
}
