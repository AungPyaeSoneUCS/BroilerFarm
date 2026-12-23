package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.payment.PaymentChannelResponse;
import com.poultry.broiler_farming_system.service.payment.PaymentChannelService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Any authenticated user -- this is what populates the radio buttons on the
// farmer's payment request page (premium.jsp). No SecurityConfig rule
// needed, falls through to the default anyRequest().authenticated(). Write
// access stays admin-only via AdminPaymentChannelController.
@RestController
@RequestMapping("/api/v1/payment-channels")
@RequiredArgsConstructor
public class PaymentChannelController {

    private final PaymentChannelService paymentChannelService;

    @GetMapping
    public List<PaymentChannelResponse> listActive() {
        return paymentChannelService.listActive();
    }
}
