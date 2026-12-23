// DESTINATION: src/main/java/com/poultry/broiler_farming_system/dto/license/CreateLicenseRequest.java

package com.poultry.broiler_farming_system.dto.license;

import java.time.LocalDate;

/**
 * Farmer submits a new မွေးမြူရေး လိုင်စင် for admin verification.
 *
 * <p>Bound via {@code @ModelAttribute} from {@code multipart/form-data}, not a
 * JSON {@code @RequestBody} -- a request cannot mix a JSON body with a file
 * part, and the licence scan travels alongside these fields. Same pattern as
 * CreatePaymentTransactionRequest.
 *
 * <p>No documentUrl field: the URL is computed server-side by
 * FileStorageService once the photo is stored. A client-supplied URL would either
 * be ignored or, worse, point the licence at a file the farmer does not own.
 *
 * <p>No status field: a farmer cannot declare their own licence ACTIVE. It is
 * created PENDING_VERIFICATION and only an admin moves it, which is the whole
 * point of verification.
 */
public record CreateLicenseRequest(
        String licenseNo,
        String region,
        /** Detailed address within the region. Optional -- region is what the
         *  licence is legally scoped to; this is for humans reading the row. */
        String address,
        Integer capacity,
        LocalDate issueDate,
        LocalDate expiryDate
) {
}
