package com.poultry.broiler_farming_system.dto.estimation;

import java.util.List;

public record SaveBatchMedicinePricesRequest(
        List<BatchMedicinePriceItem> prices
) {
}
