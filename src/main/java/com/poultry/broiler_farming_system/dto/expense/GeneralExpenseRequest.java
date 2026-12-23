package com.poultry.broiler_farming_system.dto.expense;

import java.math.BigDecimal;
import java.time.LocalDate;

// JSON body for adding or editing one အထွေထွေ ကုန်ကျစရိတ် row.
// expenseDate is optional -- omitted means "today", which is what the
// dynamic-row form sends for a freshly typed line.
public record GeneralExpenseRequest(
        // ကုန်ကျစရိတ် အမည်
        String expenseName,
        // ပမာဏ
        BigDecimal amount,
        // အကြောင်းအရာများ
        String description,
        LocalDate expenseDate) {
}
