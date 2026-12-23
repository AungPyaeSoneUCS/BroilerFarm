package com.poultry.broiler_farming_system.dto.marketplace;

// Payload behind the unread badge on the buyer's "အော်ဒါ မှတ်တမ်း" sidebar
// item, polled from every guest page by guest-common.js.
//
// unreadCount is what the badge shows: orders the seller has answered
// (accepted or rejected) that the buyer hasn't opened their Order History
// since. pendingCount is how many are still awaiting an answer -- not part of
// the badge, since nothing has happened for the buyer to read yet, but shown
// as a plain counter on the page itself.
public record BuyerOrderBadgeResponse(long unreadCount, long pendingCount) {
}
