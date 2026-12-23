package com.poultry.broiler_farming_system.dto.groupchat;

public record AdminGroupChatMemberResponse(
        Long userId,
        // NEW: OpaqueIdCodec token -- group-chats-page.js's member-roster
        // "ပရိုဖိုင်" link uses this instead of userId, so the group chat
        // page never puts a raw database id in a /admin/users/{...} URL.
        String profileToken,
        String username,
        String fullName
) {
}
