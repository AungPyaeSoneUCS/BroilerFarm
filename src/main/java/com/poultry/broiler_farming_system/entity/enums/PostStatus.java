package com.poultry.broiler_farming_system.entity.enums;

// Replaces the old pay-to-post gate: every new SalesPost/BuyRequest now
// starts PENDING and is only visible in the public marketplace listing
// once an Admin clicks Accept (-> APPROVED). REJECTED posts stay in the
// table (for the creator's own history / admin audit trail) but never
// appear in the public feed.
public enum PostStatus {
    PENDING,
    APPROVED,
    REJECTED
}
