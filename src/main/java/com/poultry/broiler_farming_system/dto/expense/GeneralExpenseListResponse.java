package com.poultry.broiler_farming_system.dto.expense;

import java.math.BigDecimal;
import java.util.List;

// The rows plus their running total, so the form's "စုစုပေါင်း" line is a
// server-computed figure rather than something the client re-adds and can
// drift on. The client still sums locally while the farmer types -- that is a
// preview; this is the number of record.
public record GeneralExpenseListResponse(
        List<GeneralExpenseResponse> expenses,
        BigDecimal totalAmount) {
}
