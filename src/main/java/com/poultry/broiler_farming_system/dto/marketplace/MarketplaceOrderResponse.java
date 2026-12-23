package com.poultry.broiler_farming_system.dto.marketplace;

import com.poultry.broiler_farming_system.entity.enums.OrderStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

// One order row, as shown in the seller's အော်ဒါများ tab and on the buyer's
// own order list. Carries every column the spec's order table needs: order
// date, buyer name/phone/location, requested quantity, average weight, unit
// price, total, and the payment slip(s).
public record MarketplaceOrderResponse(
        Long id,
        // Exactly one of salesPostId / buyRequestOfferId is set, saying how the
        // deal was struck: ordered off a sell post, or an accepted offer on the
        // buyer's own demand post.
        Long salesPostId,
        Long buyRequestOfferId,
        // Display label for whichever of those two it came from -- the sell
        // post's title, or the demand post's title for an offer order. Photo
        // and remaining-quantity are sell-post-only and stay null otherwise.
        String salesPostTitle,
        String salesPostPhotoUrl,
        Integer salesPostRemainingQuantity,
        // ကြက်ခြံအမည် -- the farm the sold birds came from, printed on the
        // voucher so a buyer holding two receipts can tell which farm each came
        // from. Set for both kinds of order now: a sell-post order traces
        // through the post's batch, an offer order through the batch the farmer
        // picked when quoting (required on every offer). Still null for a
        // legacy sell post that was never linked to a batch, or a legacy offer
        // made before the batch became mandatory; the voucher omits the line
        // entirely in that case rather than printing an empty label.
        String farmName,
        Long sellerId,
        String sellerUsername,
        String sellerPhone,
        Long buyerId,
        String buyerUsername,
        String buyerName,
        String buyerPhone,
        String buyerLocation,
        Integer quantity,
        BigDecimal averageWeight,
        WeightUnit weightUnit,
        BigDecimal unitPrice,
        PriceUnit priceUnit,
        BigDecimal totalAmount,
        String paymentMethodName,
        String paymentAccountNumber,
        // LEGACY single-slip fields -- null on every order placed after the
        // multi-slip workflow shipped (see MarketplaceOrder's class javadoc);
        // still populated for an order placed before it, since that one slip
        // was never migrated into paymentSlips below.
        String paymentScreenshotUrl,
        String transactionLast6,
        // One row per KPay transfer, in the order the buyer entered them.
        // Always non-empty for an order placed after the multi-slip workflow
        // shipped; empty (not null) for a legacy order, which carries its one
        // slip in paymentScreenshotUrl/transactionLast6 above instead.
        List<PaymentSlipResponse> paymentSlips,
        OrderStatus status,
        String rejectionReason,
        Boolean seenBySeller,
        // False while the seller's accept/reject is still unread by the buyer
        // -- the Order History table highlights those rows.
        Boolean responseSeenByBuyer,
        LocalDateTime orderedAt,
        LocalDateTime respondedAt) {
}
