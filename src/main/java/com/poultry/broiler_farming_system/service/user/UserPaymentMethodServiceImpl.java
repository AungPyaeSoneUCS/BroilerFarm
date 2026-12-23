package com.poultry.broiler_farming_system.service.user;

import com.poultry.broiler_farming_system.dto.user.CreatePaymentMethodRequest;
import com.poultry.broiler_farming_system.dto.user.PaymentMethodResponse;
import com.poultry.broiler_farming_system.dto.user.UpdatePaymentMethodRequest;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.UserPaymentMethod;
import com.poultry.broiler_farming_system.entity.enums.AccountType;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.UserPaymentMethodRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional
public class UserPaymentMethodServiceImpl implements UserPaymentMethodService {

    private static final int MAX_METHODS_PER_USER = 10;

    // Mirror the user_payment_methods column widths. Without these an
    // over-long value reached MySQL and came back as a 500
    // (DataIntegrityViolationException) instead of a readable 400.
    private static final int MAX_METHOD_NAME_LENGTH = 50;
    private static final int MAX_ACCOUNT_NAME_LENGTH = 100;
    private static final int MAX_ACCOUNT_NUMBER_LENGTH = 50;

    private final UserPaymentMethodRepository paymentMethodRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PaymentMethodResponse> listMine(Long userId) {
        return listForUser(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentMethodResponse> listForUser(Long userId) {
        return paymentMethodRepository.findByUserIdOrderByDisplayOrderAscIdAsc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public PaymentMethodResponse add(Long userId, CreatePaymentMethodRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("A request body is required.");
        }
        String methodName = requireText(request.methodName(), "Payment method name", MAX_METHOD_NAME_LENGTH);
        String accountNumber = requireText(request.accountNumber(), "Account number", MAX_ACCOUNT_NUMBER_LENGTH);
        String accountName = optionalText(request.accountName(), "Account name", MAX_ACCOUNT_NAME_LENGTH);

        if (paymentMethodRepository.countByUserId(userId) >= MAX_METHODS_PER_USER) {
            throw new IllegalArgumentException("You can save at most " + MAX_METHODS_PER_USER + " payment methods.");
        }

        User user = loadUser(userId);
        requirePremiumFarmer(user);

        UserPaymentMethod method = new UserPaymentMethod();
        method.setUser(user);
        method.setMethodName(methodName);
        method.setAccountName(accountName);
        method.setAccountNumber(accountNumber);
        method.setDisplayOrder(nextDisplayOrder(userId));

        return toResponse(paymentMethodRepository.save(method));
    }

    /**
     * Owner-only edit of an existing row. This is the operation that was
     * missing entirely -- the front end had no endpoint to call, so an "edit"
     * fell back to POST and created a duplicate row instead.
     *
     * Note on history: MarketplaceOrder snapshots methodName/accountNumber at
     * checkout time (see MarketplaceOrderServiceImpl), so editing here does
     * NOT retroactively rewrite what a buyer was shown on a past order. That
     * is intentional, and is exactly why an in-place update is safe.
     */
    @Override
    public PaymentMethodResponse update(Long userId, Long methodId, UpdatePaymentMethodRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("A request body is required.");
        }
        String methodName = requireText(request.methodName(), "Payment method name", MAX_METHOD_NAME_LENGTH);
        String accountNumber = requireText(request.accountNumber(), "Account number", MAX_ACCOUNT_NUMBER_LENGTH);
        String accountName = optionalText(request.accountName(), "Account name", MAX_ACCOUNT_NAME_LENGTH);

        UserPaymentMethod method = paymentMethodRepository.findById(methodId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment method " + methodId + " was not found."));

        // Ownership BEFORE anything else -- otherwise a farmer could PUT over
        // another seller's account number and redirect that seller's payments.
        if (method.getUser() == null || !method.getUser().getId().equals(userId)) {
            throw new UnauthorizedActionException("You can only edit your own payment methods.");
        }

        // Re-checked on every edit, not just on add: a farmer whose premium has
        // since lapsed (back to FREE) must not keep curating the account
        // details buyers are told to transfer money to.
        requirePremiumFarmer(loadUser(userId));

        method.setMethodName(methodName);
        method.setAccountName(accountName);
        method.setAccountNumber(accountNumber);
        // displayOrder deliberately untouched -- the row keeps its position in
        // the seller's list after an edit.

        return toResponse(paymentMethodRepository.save(method));
    }

    @Override
    public void delete(Long userId, Long methodId) {
        UserPaymentMethod method = paymentMethodRepository.findById(methodId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment method " + methodId + " was not found."));
        if (method.getUser() == null || !method.getUser().getId().equals(userId)) {
            throw new UnauthorizedActionException("You can only delete your own payment methods.");
        }
        paymentMethodRepository.delete(method);
    }

    // ---- helpers ----

    private User loadUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " was not found."));
    }

    // Only a premium (PAID) Poultry Farmer -- i.e. one whose one-time
    // premium/batch-registration fee has been APPROVED by an admin, which is
    // exactly what sets UserRole.PAID (see PaymentTransactionServiceImpl
    // .applyApprovalEffect) -- may manage payment methods. Non-premium or
    // unapproved farmers (still FREE) cannot.
    private void requirePremiumFarmer(User user) {
        if (user.getAccountType() != AccountType.FARMER || user.getRole() != UserRole.PAID) {
            throw new UnauthorizedActionException(
                    "Only premium, admin-approved Poultry Farmers can manage payment methods.");
        }
    }

    // Was countByUserId(userId), which collides after a delete: remove the
    // first of three rows and the next add() gets displayOrder 2 -- the same
    // value an existing row already has -- so list order silently becomes
    // id-dependent and unstable.
    private int nextDisplayOrder(Long userId) {
        return paymentMethodRepository.findByUserIdOrderByDisplayOrderAscIdAsc(userId).stream()
                .map(UserPaymentMethod::getDisplayOrder)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .map(max -> max + 1)
                .orElse(0);
    }

    private String requireText(String value, String label, int maxLength) {
        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException(label + " is required.");
        }
        String trimmed = value.trim();
        if (trimmed.length() > maxLength) {
            throw new IllegalArgumentException(label + " must be at most " + maxLength + " characters.");
        }
        return trimmed;
    }

    private String optionalText(String value, String label, int maxLength) {
        if (!StringUtils.hasText(value)) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.length() > maxLength) {
            throw new IllegalArgumentException(label + " must be at most " + maxLength + " characters.");
        }
        return trimmed;
    }

    private PaymentMethodResponse toResponse(UserPaymentMethod method) {
        return new PaymentMethodResponse(
                method.getId(),
                method.getMethodName(),
                method.getAccountName(),
                method.getAccountNumber(),
                method.getDisplayOrder()
        );
    }
}
