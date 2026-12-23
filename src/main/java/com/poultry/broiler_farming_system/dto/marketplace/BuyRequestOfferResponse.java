package com.poultry.broiler_farming_system.dto.marketplace;

import com.poultry.broiler_farming_system.dto.user.PaymentMethodResponse;
import com.poultry.broiler_farming_system.entity.enums.OfferStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

// One farmer's offer on a buyer's demand post.
//
// Carries the seller's contact details and saved payment methods alongside the
// quote, because the buyer's checkout modal opens straight off this object:
// it has to show who to ring, where to collect from, and which wallet to
// transfer to without a second round-trip. Those fields are read from the
// farmer's profile at response time, never from client input.
public record BuyRequestOfferResponse(
        Long id,
        Long buyRequestId,
        String buyRequestTitle,
        Long farmerId,
        String farmerUsername,
        String farmerProfileImageUrl,
        // Seller contact, auto-filled from the farmer's profile.
        String farmerLocation,
        String farmerPhone,
        Long batchId,
        String batchName,
        // ကြက်ခြံ၏နေရပ်လိပ်စာ အတိအကျ
        String farmAddress,
        // တစ်ပိဿာဈေး
        BigDecimal offeredPrice,
        PriceUnit priceUnit,
        Integer offeredQuantity,
        // ပျမ်းမျှပိဿာ
        BigDecimal averageWeight,
        WeightUnit weightUnit,
        // စုစုပေါင်းကုန်ကျစရိတ် -- computed server-side so the buyer's modal and
        // the order that follows can never disagree about the price.
        BigDecimal totalAmount,
        String message,
        OfferStatus status,
        // Where the buyer transfers to, for the checkout modal's dropdown.
        List<PaymentMethodResponse> sellerPaymentMethods,
        LocalDateTime respondedAt,
        LocalDateTime createdDate
) {
}
