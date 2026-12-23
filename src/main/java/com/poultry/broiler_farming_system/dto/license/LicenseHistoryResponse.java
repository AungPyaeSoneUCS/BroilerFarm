package com.poultry.broiler_farming_system.dto.license;

import com.poultry.broiler_farming_system.entity.enums.LicenseHistoryAction;
import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** One immutable row of လိုင်စင် မှတ်တမ်း. */
public record LicenseHistoryResponse(
        Long id,
        Integer versionNo,
        LicenseHistoryAction action,
        Integer capacity,
        LocalDate issueDate,
        LocalDate expiryDate,
        LicenseStatus status,
        String documentUrl,
        String note,
        String performedByName,
        LocalDateTime performedAt
) {
}
