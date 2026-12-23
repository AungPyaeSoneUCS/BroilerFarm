package com.poultry.broiler_farming_system.dto.marketplace;

// Payload behind the sidebar bell on "မိမိ၏အရောင်းမှတ်တမ်းနှင့် အော်ဒါများ",
// polled from every farmer page by sidebar-notifications.js.
//
// pendingCount drives the badge: it stays lit for as long as at least one
// order is still awaiting the seller's accept/reject, so simply visiting the
// page cannot dismiss work that hasn't been done.
//
// unseenCount counts orders that arrived since the seller last opened the
// Orders tab. It is NOT the badge -- it drives the per-row "new" highlight on
// the page, which is a "what changed since I last looked" cue and so should
// clear on visit.
public record SellerOrderBadgeResponse(long unseenCount, long pendingCount) {
}
