package com.poultry.broiler_farming_system.dto.payment;

/**
 * How many payment screenshots are still PENDING an admin decision.
 *
 * Wrapped in a record rather than returned as a bare JSON number so the
 * sidebar badge endpoint has room to grow (a per-type breakdown, a
 * "newest pending" timestamp) without breaking the client that reads it.
 */
public record PendingPaymentCountResponse(long pendingCount) {
}
