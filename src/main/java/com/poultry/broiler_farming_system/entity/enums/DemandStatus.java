package com.poultry.broiler_farming_system.entity.enums;

// Demand-post lifecycle, kept SEPARATE from the shared moderation PostStatus
// (PENDING/APPROVED/REJECTED, also used by SalesPost). An APPROVED BuyRequest
// that is still OPEN is shown as "ACTIVE" in the marketplace; once the buyer
// completes a deal with a farmer it becomes FULFILLED and drops out of the
// public feed. Only APPROVED + OPEN requests accept farmer offers.
public enum DemandStatus {
    OPEN,
    FULFILLED
}
