package com.poultry.broiler_farming_system.dto.estimation;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record EstimationConfigResponse(
        BigDecimal chickFeedPricePerBag,
        BigDecimal growerFeedPricePerBag,
        BigDecimal broilerLayerFeedPricePerBag,
        BigDecimal pricePerChick,
        Long benchmarkBatchSize,
        BigDecimal chickFeedBagsPer1000,
        BigDecimal growerFeedBagsPer1000,
        BigDecimal broilerLayerFeedBagsPer1000,
        LocalDateTime baseConfigUpdatedAt,
        List<MedicineConfigResponse> medicines
) {
}
