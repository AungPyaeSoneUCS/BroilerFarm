package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;

public record BatchMedicinePriceItem(
        Long medicineConfigId,
        BigDecimal retailPricePerBottle
) {
}
