package com.poultry.broiler_farming_system.service.user;

import com.poultry.broiler_farming_system.dto.user.CreatePaymentMethodRequest;
import com.poultry.broiler_farming_system.dto.user.PaymentMethodResponse;
import com.poultry.broiler_farming_system.dto.user.UpdatePaymentMethodRequest;

import java.util.List;

// A user's saved payment methods (Seller side). Buyers read another user's
// methods (read-only) when paying for an order/offer -- see
// listForUser(sellerId) used by the order flow.
public interface UserPaymentMethodService {

    // The caller's own methods, in display order.
    List<PaymentMethodResponse> listMine(Long userId);

    // Any user's methods, read-only -- used when a buyer chooses where to pay a
    // given seller.
    List<PaymentMethodResponse> listForUser(Long userId);

    PaymentMethodResponse add(Long userId, CreatePaymentMethodRequest request);

    // Owner-only edit. Does NOT touch displayOrder, and is deliberately exempt
    // from MAX_METHODS_PER_USER -- a user already at the cap must still be able
    // to correct a typo in a row they already own.
    PaymentMethodResponse update(Long userId, Long methodId, UpdatePaymentMethodRequest request);

    // Owner-only delete.
    void delete(Long userId, Long methodId);
}
