package com.poultry.broiler_farming_system.dto.payment;

import com.poultry.broiler_farming_system.entity.enums.PaymentStatus;
import com.poultry.broiler_farming_system.entity.enums.PaymentType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentTransactionResponse(
        Long id,
        Long userId,
        String userUsername,
        // NEW: needed so the Admin > Payments "Farmer" column can show the
        // farmer's display name + profile photo instead of just their
        // username -- see AdminPaymentTransactionController / payments-page.js.
        String userFullName,
        String userProfileImageUrl,
        Long batchId,
        String batchName,
        PaymentType paymentType,
        String paymentMethod,
        String paymentPhoneNumber,
        // Only non-null for POSTING_EXTENSION requests -- the snapshotted
        // duration of the package the farmer picked at submission time.
        Integer postingExtensionDurationMonths,
        // Shown to the farmer on their request list and to the admin on the
        // review screen. Null for rows created before this field existed.
        String transactionLast6,
        String screenshotUrl,
        PaymentStatus status,
        LocalDateTime transactionTimestamp,
        Long reviewedByAdminId,
        LocalDateTime reviewedAt,
        BigDecimal amount,
        String rejectionReason
) {
}
