package com.poultry.broiler_farming_system.dto.payment;

import com.poultry.broiler_farming_system.entity.enums.PaymentType;

// URL is computed server-side by FileStorageService once it's stored.
// Bound via @ModelAttribute from multipart/form-data fields (sent alongside
// the image file), not a JSON @RequestBody -- a request can't mix a JSON
// body with a file part.
public record CreatePaymentTransactionRequest(
        Long batchId,
        PaymentType paymentType,
        // Which radio button the farmer picked for HOW they paid (see
        // PaymentChannelController). Looked up and snapshotted onto the
        // transaction's paymentMethod/paymentPhoneNumber.
        Long paymentChannelId,
        // Which package the farmer picked for WHAT they're paying for --
        // only meaningful when paymentType is POSTING_EXTENSION (see
        // PostFeePackageController). Looked up and snapshotted onto the
        // transaction's amount/postingExtensionDurationMonths. Ignored for
        // BATCH_REGISTRATION, where the fee comes from PremiumFeeTier by
        // chicken count instead.
        Long postFeePackageId,
        // The last 6 digits of the farmer's transfer reference, typed into the
        // premium form. Validated and normalized server-side (Myanmar digits
        // included) by PaymentTransactionServiceImpl#normalizeLast6.
        String transactionLast6
) {
}
