package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.payment.BulkImportPremiumFeeTiersRequest;
import com.poultry.broiler_farming_system.dto.payment.PremiumFeeTierResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPremiumFeeTierRequest;
import com.poultry.broiler_farming_system.service.payment.PremiumFeeTierService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Admin-only, covered by SecurityConfig's existing "/api/v1/admin/**" ->
// hasRole("ADMIN") rule, no separate matcher needed.
@RestController
@RequestMapping("/api/v1/admin/premium-fee-tiers")
@RequiredArgsConstructor
public class AdminPremiumFeeTierController {

    private final PremiumFeeTierService premiumFeeTierService;

    @GetMapping
    public List<PremiumFeeTierResponse> listAll() {
        return premiumFeeTierService.listAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PremiumFeeTierResponse create(@RequestBody UpsertPremiumFeeTierRequest request) {
        return premiumFeeTierService.create(request);
    }

    @PutMapping("/{tierId}")
    public PremiumFeeTierResponse update(
            @PathVariable Long tierId, @RequestBody UpsertPremiumFeeTierRequest request) {
        return premiumFeeTierService.update(tierId, request);
    }

    @DeleteMapping("/{tierId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long tierId) {
        premiumFeeTierService.delete(tierId);
    }

    // Paste-the-whole-table endpoint -- REPLACES every existing tier row.
    // e.g. { "rawText": "0-500=15000\n501-1000=25000\n1001-5000=40000" }
    @PostMapping("/bulk-import")
    public List<PremiumFeeTierResponse> bulkImport(@RequestBody BulkImportPremiumFeeTiersRequest request) {
        return premiumFeeTierService.bulkImport(request);
    }
}
