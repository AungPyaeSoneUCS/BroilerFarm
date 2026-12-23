package com.poultry.broiler_farming_system.dto.user;

// JSON body to edit an existing payment method. Same shape as
// CreatePaymentMethodRequest, kept as its own record so the two can diverge
// later (e.g. adding displayOrder reordering to edit only) without one
// endpoint's validation silently changing the other's.
//
// methodName + accountNumber are required; accountName is optional -- send
// null or "" to clear it.
public record UpdatePaymentMethodRequest(
        String methodName,
        String accountName,
        String accountNumber
) {
}
