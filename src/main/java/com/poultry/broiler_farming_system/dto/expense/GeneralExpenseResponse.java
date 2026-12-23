package com.poultry.broiler_farming_system.dto.expense;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record GeneralExpenseResponse(
        Long id,
        Long batchId,
        String expenseName,
        BigDecimal amount,
        String description,
        LocalDateTime expenseDate) {
}
