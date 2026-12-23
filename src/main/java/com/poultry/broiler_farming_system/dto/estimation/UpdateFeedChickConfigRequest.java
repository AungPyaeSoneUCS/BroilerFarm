package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;

public record UpdateFeedChickConfigRequest(
        BigDecimal chickFeedPricePerKg,
        BigDecimal growerFeedPricePerKg,
        BigDecimal broilerLayerFeedPricePerKg,
        BigDecimal pricePerChick,
        Long benchmarkBatchSize,
        BigDecimal chickFeedBagsPer1000,
        BigDecimal growerFeedBagsPer1000,
        BigDecimal broilerLayerFeedBagsPer1000
) {
}
