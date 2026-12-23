package com.poultry.broiler_farming_system.dto.license;

import com.poultry.broiler_farming_system.entity.enums.RequestStatus;

import java.time.LocalDateTime;

public record CapacityChangeRequestResponse(
        Long id,
        Long licenseId,
        String licenseNo,
        String farmerName,
        Integer currentCapacity,
        Integer requestedCapacity,
        Integer allocatedCapacity,
        String reason,
        String documentUrl,
        RequestStatus status,
        String adminNote,
        String reviewedByName,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt
) {
}
