package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.payment.PaymentChannelResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPaymentChannelRequest;
import com.poultry.broiler_farming_system.service.payment.PaymentChannelService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Admin-only, covered by SecurityConfig's existing "/api/v1/admin/**" ->
// hasRole("ADMIN") rule. Farmers read this same data through
// PaymentChannelController's separate, unrestricted GET instead.
@RestController
@RequestMapping("/api/v1/admin/payment-channels")
@RequiredArgsConstructor
public class AdminPaymentChannelController {

    private final PaymentChannelService paymentChannelService;

    // Includes inactive channels -- the admin management page needs to see
    // (and be able to reactivate) those too, unlike the farmer-facing list.
    @GetMapping
    public List<PaymentChannelResponse> listAll() {
        return paymentChannelService.listAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentChannelResponse create(@RequestBody UpsertPaymentChannelRequest request) {
        return paymentChannelService.create(request);
    }

    @PutMapping("/{channelId}")
    public PaymentChannelResponse update(
            @PathVariable Long channelId, @RequestBody UpsertPaymentChannelRequest request) {
        return paymentChannelService.update(channelId, request);
    }

    @DeleteMapping("/{channelId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long channelId) {
        paymentChannelService.delete(channelId);
    }
}
