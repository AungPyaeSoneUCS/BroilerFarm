package com.poultry.broiler_farming_system.dto.license;

import com.poultry.broiler_farming_system.entity.enums.RequestStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record LicenseRenewalRequestResponse(
        Long id,
        Long licenseId,
        String licenseNo,
        String farmerName,
        LocalDate currentExpiry,
        LocalDate requestedExpiry,
        String documentUrl,
        RequestStatus status,
        String farmerNote,
        String adminNote,
        String reviewedByName,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt
) {
}
