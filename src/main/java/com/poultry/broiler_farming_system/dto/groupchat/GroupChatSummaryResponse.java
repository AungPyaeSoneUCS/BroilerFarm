package com.poultry.broiler_farming_system.dto.groupchat;

import java.time.LocalDateTime;

// Farmer/Admin-facing view of the shared group -- trimmed down from
// AdminGroupChatDetailResponse (no createdBy audit fields, and deliberately NO
// member list: a member sees only how MANY people are in the room, never who.
// The roster is admin-only, served by getSharedGroupDetail()).
//
// canEditProfile is computed from the caller's CURRENT role on every request
// rather than read from the role cached in localStorage at login time -- the
// same reason loadSharedGroup() defers to the server's 403 instead of
// pre-checking that cached value. It gates only whether the UI OFFERS the
// profile controls; the endpoints behind them are ROLE_ADMIN regardless.
public record GroupChatSummaryResponse(
        Long id,
        String groupName,
        String imageUrl,
        long memberCount,
        String lastMessagePreview,
        LocalDateTime lastMessageAt,
        boolean canEditProfile,
        long unreadCount
) {
}
