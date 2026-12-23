package com.poultry.broiler_farming_system.dto.payment;

public record PaymentChannelResponse(
        Long id,
        String methodName,
        String phoneNumber,
        Boolean isActive,
        Integer displayOrder
) {
}
