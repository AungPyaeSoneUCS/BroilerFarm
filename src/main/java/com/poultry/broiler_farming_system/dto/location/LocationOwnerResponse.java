package com.poultry.broiler_farming_system.dto.location;

/**
 * NOTE: assumes User has getPhoneNumber(). Drop that field from here (and
 * from LocationSummaryServiceImpl) if it doesn't exist on your User entity.
 */
public record LocationOwnerResponse(
        Long userId,
        // NEW: OpaqueIdCodec token -- locations-page.js's owner-name link
        // uses this instead of userId, so it never puts a raw database id
        // in a /admin/users/{...} URL.
        String profileToken,
        String fullName,
        String username,
        String phoneNumber,
        long farmCount
) {
}
