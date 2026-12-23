package com.poultry.broiler_farming_system.dto.user;

// JSON body to add a payment method. methodName + accountNumber are required;
// accountName is optional.
public record CreatePaymentMethodRequest(
        String methodName,
        String accountName,
        String accountNumber
) {
}
