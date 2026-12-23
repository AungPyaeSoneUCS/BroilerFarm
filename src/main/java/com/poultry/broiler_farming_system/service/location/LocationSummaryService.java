package com.poultry.broiler_farming_system.service.location;

import com.poultry.broiler_farming_system.dto.location.LocationSummaryResponse;

import java.util.List;

public interface LocationSummaryService {

    /** One entry per distinct location value among FARMER accounts, sorted by farmer count descending. */
    List<LocationSummaryResponse> getLocationSummaries();
}
