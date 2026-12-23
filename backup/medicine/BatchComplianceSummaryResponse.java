package com.poultry.broiler_farming_system.dto.medicine;

public record BatchComplianceSummaryResponse(
        Long batchId,
        String batchName,
        Long farmerId,
        String farmerFullName,
        long dueCount,
        long completedCount,
        long overdueCount,
        double complianceRatePercent
) {
}
