package com.poultry.broiler_farming_system.service.payment;

import com.poultry.broiler_farming_system.dto.payment.PaymentChannelResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPaymentChannelRequest;

import java.util.List;

public interface PaymentChannelService {

    // For the admin management page -- includes inactive channels too.
    List<PaymentChannelResponse> listAll();

    // For the farmer's radio buttons -- active channels only. See
    // PaymentChannelController (no admin restriction: any authenticated
    // user can read this list, only writes are admin-only).
    List<PaymentChannelResponse> listActive();

    PaymentChannelResponse create(UpsertPaymentChannelRequest request);

    PaymentChannelResponse update(Long channelId, UpsertPaymentChannelRequest request);

    void delete(Long channelId);
}
