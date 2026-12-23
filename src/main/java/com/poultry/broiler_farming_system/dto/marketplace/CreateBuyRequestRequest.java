package com.poultry.broiler_farming_system.dto.marketplace;

import java.math.BigDecimal;

/**
 * multipart/form-data for a buyer's demand post: quantity, targetPrice,
 * location, contactPhone (+ an optional "photo" image part).
 *
 * <p>The buy-post form only asks the buyer for two things -- လိုချင်သော
 * အကောင်အရေအတွက် and ခြံဖမ်းဈေး. Location and contactPhone are auto-filled
 * read-only from their profile.
 *
 * <p>{@code title} and {@code description} remain on the record because every
 * post needs a human label, but the form no longer collects them:
 * BuyRequestServiceImpl composes both from the quantity and price when they
 * arrive blank, so a well-formed post does not depend on the client sending
 * text it never asked the user for.
 *
 * <p>{@code sizeWeight} and {@code requiredDate} were removed from this form.
 * Their columns stay on the BuyRequest entity so existing posts keep rendering
 * the values they already hold -- new posts simply leave them null.
 */
public record CreateBuyRequestRequest(
        String title,
        String description,
        Integer quantity,
        BigDecimal targetPrice,
        String location,
        String contactPhone
) {
}
