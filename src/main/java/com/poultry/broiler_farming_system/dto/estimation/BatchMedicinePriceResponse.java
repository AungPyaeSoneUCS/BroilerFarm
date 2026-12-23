package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BatchMedicinePriceResponse(
        Long medicineConfigId,
        String medicineName,
        BigDecimal retailPricePerBottle,
        // The frozen per-bottle estimate, shown alongside the actual price
        // above so the cost page can preview what was budgeted for this
        // medicine without a second call.
        BigDecimal estimatedPricePerBottle,
        LocalDateTime updatedAt
) {
}
