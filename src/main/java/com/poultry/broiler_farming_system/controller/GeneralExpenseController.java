package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseListResponse;
import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseRequest;
import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.expense.GeneralExpenseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

// အထွေထွေ ကုန်ကျစရိတ် rows on the batch actual-cost page. Every method is
// ownership-checked in the service against the caller's own principal.
@RestController
@RequestMapping("/api/v1/batches/{batchId}/general-expenses")
@RequiredArgsConstructor
public class GeneralExpenseController {

    private final GeneralExpenseService generalExpenseService;

    // Rows + the server-computed စုစုပေါင်း.
    @GetMapping
    public GeneralExpenseListResponse list(@AuthenticationPrincipal UserPrincipal principal,
                                           @PathVariable Long batchId) {
        return generalExpenseService.listForBatch(principal.getId(), batchId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GeneralExpenseResponse add(@AuthenticationPrincipal UserPrincipal principal,
                                      @PathVariable Long batchId,
                                      @RequestBody GeneralExpenseRequest request) {
        return generalExpenseService.add(principal.getId(), batchId, request);
    }

    // batchId is present for URL symmetry; the expense's own batch is what the
    // service authorises against, so a mismatched pair cannot grant access.
    @PutMapping("/{expenseId}")
    public GeneralExpenseResponse update(@AuthenticationPrincipal UserPrincipal principal,
                                         @PathVariable Long batchId,
                                         @PathVariable Long expenseId,
                                         @RequestBody GeneralExpenseRequest request) {
        return generalExpenseService.update(principal.getId(), expenseId, request);
    }

    @DeleteMapping("/{expenseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserPrincipal principal,
                       @PathVariable Long batchId,
                       @PathVariable Long expenseId) {
        generalExpenseService.delete(principal.getId(), expenseId);
    }
}
