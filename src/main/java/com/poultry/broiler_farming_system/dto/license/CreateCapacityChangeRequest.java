package com.poultry.broiler_farming_system.dto.license;

/**
 * ကန့်သတ်ချက် ပြင်ဆင် လျှောက်လွှာ.
 *
 * <p>currentCapacity is NOT accepted from the client -- the service reads it
 * off the licence. A client-supplied "current" value is either redundant or
 * wrong, and if wrong it would be recorded as the baseline an admin later
 * approves against.
 */
public record CreateCapacityChangeRequest(
        Long licenseId,
        Integer requestedCapacity,
        String reason,
        String documentUrl
) {
}
