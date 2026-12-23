package com.poultry.broiler_farming_system.dto.user;

// A saved payment method, returned to the owner (profile management) and to
// buyers (read-only, when choosing where to pay for an order/offer).
public record PaymentMethodResponse(
        Long id,
        String methodName,
        String accountName,
        String accountNumber,
        Integer displayOrder
) {
}
