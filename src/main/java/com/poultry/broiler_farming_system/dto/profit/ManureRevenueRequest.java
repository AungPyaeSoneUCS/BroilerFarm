package com.poultry.broiler_farming_system.dto.profit;

import java.math.BigDecimal;

// ကြက်ချေး ရောင်းရငွေ။ Both figures are optional -- see BatchManureRevenue's
// javadoc for why a farmer must be able to save a bag count without a price.
public record ManureRevenueRequest(
        Integer bagCount,
        BigDecimal pricePerBag,
        String note) {
}
