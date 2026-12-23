package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * The single definition of what an order costs.
 *
 * <p>Both routes to an order price through here -- a buyer ordering off a sell
 * post, and a buyer accepting a farmer's offer on their demand post -- so the
 * figure quoted in a checkout modal, the figure stored on the order, and the
 * figure printed on the PDF can never disagree. It also has to match the
 * preview arithmetic in the two front-end checkout scripts; that duplication
 * is unavoidable (the preview must update as the buyer types, before any
 * request), so this class is the authority and the client's number is only
 * ever a hint.
 */
public final class MarketplacePricing {

    // 1 viss = 1.63293 kg. Only needed when a price is quoted per viss but the
    // weight is advertised in kg -- both units are selectable independently.
    private static final BigDecimal KG_PER_VISS = new BigDecimal("1.63293");

    private MarketplacePricing() {
    }

    /**
     * <ul>
     *   <li>PER_BIRD -- unit price x birds, weight is irrelevant.</li>
     *   <li>PER_VISS -- unit price x average weight per bird (converted to
     *       viss if quoted in kg) x birds.</li>
     * </ul>
     *
     * A per-viss price with no average weight has no computable total, so it
     * is refused rather than silently billed as if the price were per bird --
     * that would understate a ~2 viss bird by half. Callers validate up front
     * so this only fires on data that predates the rule.
     */
    public static BigDecimal computeTotal(BigDecimal unitPrice, PriceUnit priceUnit, BigDecimal averageWeight,
                                          WeightUnit weightUnit, int quantity) {
        if (unitPrice == null) {
            throw new InvalidRequestStateException("No price is set, so a total cannot be computed.");
        }
        BigDecimal birds = BigDecimal.valueOf(quantity);
        if (priceUnit == PriceUnit.PER_BIRD) {
            return unitPrice.multiply(birds).setScale(2, RoundingMode.HALF_UP);
        }
        if (averageWeight == null || averageWeight.signum() <= 0) {
            throw new InvalidRequestStateException(
                    "This is priced per viss but has no average bird weight, so a total cannot be computed.");
        }
        BigDecimal weightInViss = weightUnit == WeightUnit.KG
                ? averageWeight.divide(KG_PER_VISS, 6, RoundingMode.HALF_UP)
                : averageWeight;
        return unitPrice.multiply(weightInViss).multiply(birds).setScale(2, RoundingMode.HALF_UP);
    }
}
