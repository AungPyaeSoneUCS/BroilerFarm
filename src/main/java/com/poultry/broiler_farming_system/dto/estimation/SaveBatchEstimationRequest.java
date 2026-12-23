package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;
import java.util.List;

public record SaveBatchEstimationRequest(
        BigDecimal pricePerChick,
        BigDecimal chickFeedPricePerBag,
        BigDecimal growerFeedPricePerBag,
        BigDecimal finisherFeedPricePerBag,
        List<BatchMedicinePriceItem> medicinePrices
) {
}
