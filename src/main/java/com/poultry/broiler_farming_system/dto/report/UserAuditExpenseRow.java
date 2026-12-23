package com.poultry.broiler_farming_system.dto.report;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record UserAuditExpenseRow(
        String batchName,
        String description,
        BigDecimal finalCostIncurred,
        LocalDateTime expenseDate
) {
}
