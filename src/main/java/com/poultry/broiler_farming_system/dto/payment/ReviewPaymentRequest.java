package com.poultry.broiler_farming_system.dto.payment;

import com.poultry.broiler_farming_system.entity.enums.PaymentStatus;

// adminId is NOT a field here -- it's the authenticated caller (SecurityConfig
// requires ROLE_ADMIN on this endpoint), not client input. A client-supplied
// adminId would let one admin's request masquerade as another's approval.
// decision must be APPROVED or REJECTED; PENDING is rejected as invalid input.
//
// reason: required when decision is REJECTED (see
// PaymentTransactionServiceImpl.reviewPayment) -- the admin's typed
// explanation from the reject-confirmation modal. Ignored when decision is
// APPROVED. Stored verbatim on PaymentTransaction.rejectionReason and echoed
// into the notification pushed to the farmer.
public record ReviewPaymentRequest(PaymentStatus decision, String reason) {
}
