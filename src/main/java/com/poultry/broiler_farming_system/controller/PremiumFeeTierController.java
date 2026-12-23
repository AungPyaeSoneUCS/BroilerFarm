package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.payment.PremiumFeeTierResponse;
import com.poultry.broiler_farming_system.service.payment.PremiumFeeTierService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Read-only endpoint so a farmer can see the Admin-configured Premium fee
// schedule before submitting a payment request -- same "any authenticated
// user, no SecurityConfig rule needed" pattern as PaymentChannelController.
// Write access (create/update/delete/bulkImport) stays wherever your
// existing admin-only controller for this already lives -- this class adds
// a new GET-only path rather than touching that one, so there's no risk of
// colliding with whatever base path it uses.
@RestController
@RequestMapping("/api/v1/premium-fee-tiers")
@RequiredArgsConstructor
public class PremiumFeeTierController {

    private final PremiumFeeTierService premiumFeeTierService;

    @GetMapping
    public List<PremiumFeeTierResponse> listAll() {
        return premiumFeeTierService.listAll();
    }
}