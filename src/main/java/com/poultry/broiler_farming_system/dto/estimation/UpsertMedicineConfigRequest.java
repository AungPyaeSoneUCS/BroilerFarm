package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;

public record UpsertMedicineConfigRequest(
        String medicineName,
        BigDecimal adminBaselineVolume,
        BigDecimal volumePerBottle,
        String unit,
        BigDecimal pricePerUnit
) {
}
