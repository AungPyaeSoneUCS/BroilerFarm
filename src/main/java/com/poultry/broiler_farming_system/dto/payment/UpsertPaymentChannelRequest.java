package com.poultry.broiler_farming_system.dto.payment;

public record UpsertPaymentChannelRequest(
        String methodName,
        String phoneNumber,
        Boolean isActive,
        Integer displayOrder
) {
}
