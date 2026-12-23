// DESTINATION: src/main/java/com/poultry/broiler_farming_system/dto/license/CreateLicenseRenewalRequest.java

package com.poultry.broiler_farming_system.dto.license;

import java.time.LocalDate;

/**
 * သက်တမ်းတိုး လျှောက်လွှာ.
 *
 * <p>Deliberately carries NO capacity field, mirroring the entity: renewing
 * never raises capacity, and the request object gives a client nowhere to try.
 *
 * <p>documentUrl is gone as of the multipart migration -- the renewed licence
 * scan arrives as a "document" file part and FileStorageService decides where
 * it lives.
 */
public record CreateLicenseRenewalRequest(
        Long licenseId,
        LocalDate requestedExpiry,
        String farmerNote
) {
}
