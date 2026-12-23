package com.poultry.broiler_farming_system.dto.location;

import java.util.List;

public record LocationSummaryResponse(
        String location,
        long farmerCount,
        long totalFarmCount,
        List<LocationOwnerResponse> owners
) {
}
