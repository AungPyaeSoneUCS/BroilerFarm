package com.poultry.broiler_farming_system.service.expense;

import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseListResponse;
import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseRequest;
import com.poultry.broiler_farming_system.dto.expense.GeneralExpenseResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BatchExpense;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchExpenseRepository;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class GeneralExpenseServiceImpl implements GeneralExpenseService {

    private static final int MAX_NAME_LENGTH = 150;
    private static final int MAX_DESCRIPTION_LENGTH = 255;

    private final BatchExpenseRepository batchExpenseRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public GeneralExpenseListResponse listForBatch(Long callerId, Long batchId) {
        requireOwnedBatch(callerId, batchId);

        List<GeneralExpenseResponse> rows = batchExpenseRepository
                .findByBatchIdOrderByExpenseDateDesc(batchId).stream()
                .map(this::toResponse)
                .toList();

        BigDecimal total = rows.stream()
                .map(GeneralExpenseResponse::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        return new GeneralExpenseListResponse(rows, total);
    }

    @Override
    public GeneralExpenseResponse add(Long callerId, Long batchId, GeneralExpenseRequest request) {
        Batch batch = requireOwnedBatch(callerId, batchId);
        requireNotFinalized(batch);
        validate(request);

        BatchExpense expense = new BatchExpense();
        expense.setBatch(batch);
        expense.setExpenseName(request.expenseName().trim());
        expense.setAmount(request.amount().setScale(2, RoundingMode.HALF_UP));
        expense.setDescription(trimToNull(request.description()));
        expense.setExpenseDate(resolveDate(request.expenseDate()));

        return toResponse(batchExpenseRepository.save(expense));
    }

    @Override
    public GeneralExpenseResponse update(Long callerId, Long expenseId, GeneralExpenseRequest request) {
        BatchExpense expense = requireOwnedGeneralExpense(callerId, expenseId);
        validate(request);

        expense.setExpenseName(request.expenseName().trim());
        expense.setAmount(request.amount().setScale(2, RoundingMode.HALF_UP));
        expense.setDescription(trimToNull(request.description()));
        if (request.expenseDate() != null) {
            expense.setExpenseDate(request.expenseDate().atStartOfDay());
        }

        return toResponse(batchExpenseRepository.save(expense));
    }

    @Override
    public void delete(Long callerId, Long expenseId) {
        batchExpenseRepository.delete(requireOwnedGeneralExpense(callerId, expenseId));
    }

    // ------------------------------------------------------------------

    private void validate(GeneralExpenseRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("An expense body is required.");
        }
        if (!StringUtils.hasText(request.expenseName())) {
            throw new IllegalArgumentException("ကုန်ကျစရိတ် အမည် (expense name) is required.");
        }
        if (request.expenseName().trim().length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException(
                    "ကုန်ကျစရိတ် အမည် must be at most " + MAX_NAME_LENGTH + " characters.");
        }
        if (request.amount() == null || request.amount().signum() <= 0) {
            throw new IllegalArgumentException("ပမာဏ (amount) is required and must be greater than zero.");
        }
        if (request.description() != null && request.description().trim().length() > MAX_DESCRIPTION_LENGTH) {
            throw new IllegalArgumentException(
                    "အကြောင်းအရာများ must be at most " + MAX_DESCRIPTION_LENGTH + " characters.");
        }
        // A future-dated cost hasn't been incurred yet, so it would overstate
        // the batch's actual spend for every report run before that date.
        if (request.expenseDate() != null && request.expenseDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("ကုန်ကျစရိတ် ရက်စွဲ cannot be in the future.");
        }
    }

    private LocalDateTime resolveDate(LocalDate date) {
        return date != null ? date.atStartOfDay() : LocalDateTime.now();
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private Batch requireOwnedBatch(Long callerId, Long batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));
        if (batch.getFarmer().getId().equals(callerId)) {
            return batch;
        }
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + callerId + " was not found."));
        if (caller.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException("Batch " + batchId + " does not belong to you.");
        }
        return batch;
    }

    private BatchExpense requireOwnedGeneralExpense(Long callerId, Long expenseId) {
        BatchExpense expense = batchExpenseRepository.findById(expenseId)
                .orElseThrow(() -> new ResourceNotFoundException("Expense " + expenseId + " was not found."));
        Batch batch = requireOwnedBatch(callerId, expense.getBatch().getId());
        requireNotFinalized(batch);
        return expense;
    }

    /** Refuses any write on a batch whose cost accounting is already closed. */
    private void requireNotFinalized(Batch batch) {
        if (batch.isCostFinalized()) {
            throw new InvalidBatchStateException(
                    "ဤ Batch ၏ စာရင်းကို ချုပ်ပြီးဖြစ်သဖြင့် ပြင်ဆင်၍ မရတော့ပါ။");
        }
    }

    private GeneralExpenseResponse toResponse(BatchExpense expense) {
        return new GeneralExpenseResponse(
                expense.getId(),
                expense.getBatch().getId(),
                expense.getExpenseName(),
                expense.getAmount(),
                expense.getDescription(),
                expense.getExpenseDate());
    }
}
