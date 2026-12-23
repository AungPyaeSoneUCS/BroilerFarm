package com.poultry.broiler_farming_system.service.expense;

import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseListResponse;
import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseRequest;
import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseResponse;

/**
 * အထွေထွေ ကုန်ကျစရိတ် -- the free-form expense rows a farmer adds against a
 * batch (electricity, labour, transport) on the actual-cost page.
 *
 * <p>Every method verifies the caller owns the batch.
 */
public interface GeneralExpenseService {

    GeneralExpenseListResponse listForBatch(Long callerId, Long batchId);

    GeneralExpenseResponse add(Long callerId, Long batchId, GeneralExpenseRequest request);

    GeneralExpenseResponse update(Long callerId, Long expenseId, GeneralExpenseRequest request);

    void delete(Long callerId, Long expenseId);
}
