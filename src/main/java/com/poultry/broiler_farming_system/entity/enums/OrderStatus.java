package com.poultry.broiler_farming_system.entity.enums;

// Lifecycle of a MarketplaceOrder -- a Buyer's order placed against a
// Seller's sell post. Starts PENDING (the buyer has transferred and uploaded
// their slip, the seller has not looked yet); the seller then either ACCEPTs
// (which is what deducts birds from the post and its backing batch) or
// REJECTs it.
public enum OrderStatus {
    PENDING,
    ACCEPTED,
    REJECTED
}
