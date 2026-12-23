// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/dto/farm/CreateFarmRequest.java
//
// CHANGE (P0):
//   Added licenseId (now REQUIRED) plus the allocation and location fields the
//   farms table has had since license_management.sql ran.
//
// FRONT-END IMPACT -- the farm-creation form must now send licenseId.
//   The farmer picks from GET /api/v1/licenses (their own licences); only ones
//   with canStartNewBatch == true should be selectable. A request without
//   licenseId is rejected with a Myanmar message, so an un-updated form fails
//   loudly rather than creating an unlicensed farm.
// ============================================================================
package com.poultry.broiler_farming_system.dto.farm;

/**
 * Payload for POST /api/v1/farms.
 *
 * <p>farmerId is NOT a field here -- it is the authenticated caller, taken from
 * the security context in FarmController, never from client input.
 *
 * @param licenseId           REQUIRED. Which of the caller's licences this farm
 *                            is allocated against. Validated for ownership,
 *                            effective status and remaining headroom before the
 *                            farm row is written.
 * @param farmName            REQUIRED.
 * @param initialChickenCount REQUIRED. Birds the farmer intends to place in the
 *                            next run. Must be > 0 and <= farmCapacity.
 * @param farmCapacity        OPTIONAL. The shed's permitted ceiling, i.e. this
 *                            farm's slice of the licence. Defaults to
 *                            initialChickenCount when omitted, which is the
 *                            conservative reading: it claims no more licence
 *                            headroom than the farmer actually asked to use.
 * @param region              OPTIONAL. တိုင်းဒေသကြီး / ပြည်နယ်. Defaults to the
 *                            licence's own region when omitted, since a farm
 *                            registered under a Yangon licence is a Yangon farm
 *                            unless the farmer says otherwise.
 * @param district            OPTIONAL. ခရိုင်
 * @param township            OPTIONAL. မြို့နယ်
 * @param wardVillage         OPTIONAL. ရပ်ကွက် / ကျေးရွာ
 * @param address             OPTIONAL. Free-text street address.
 */
public record CreateFarmRequest(
        Long licenseId,
        String farmName,
        Integer initialChickenCount,
        Integer farmCapacity,
        String region,
        String district,
        String township,
        String wardVillage,
        String address
) {
}
