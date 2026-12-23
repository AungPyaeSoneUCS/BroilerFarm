package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record MedicineConfigResponse(
        Long id,
        String medicineName,
        BigDecimal adminBaselineVolume,
        BigDecimal volumePerBottle,
        String unit,
        BigDecimal pricePerUnit,
        LocalDateTime updatedAt
) {
}
