package com.poultry.broiler_farming_system.entity.enums;

// The channel a farmer used to actually send money before uploading their
// screenshot -- purely informational for the admin reviewing the request
// (e.g. to know which channel's transaction history to cross-check against).
// OTHER exists as an escape hatch so the submission form never blocks on a
// channel that isn't in this list yet.
public enum PaymentMethod {
    KPAY,
    WAVE_PAY,
    AYA_PAY,
    CB_PAY,
    BANK_TRANSFER,
    OTHER
}
