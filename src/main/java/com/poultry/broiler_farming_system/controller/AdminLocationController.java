package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.location.LocationSummaryResponse;
import com.poultry.broiler_farming_system.service.location.LocationSummaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/locations")
@RequiredArgsConstructor
public class AdminLocationController {

    private final LocationSummaryService locationSummaryService;

    @GetMapping
    public List<LocationSummaryResponse> getLocationSummaries() {
        return locationSummaryService.getLocationSummaries();
    }
}
