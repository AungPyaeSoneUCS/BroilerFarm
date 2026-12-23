package com.poultry.broiler_farming_system.dto.groupchat;

import java.time.LocalDateTime;

public record GroupChatMessageResponse(
        Long id,
        Long groupChatId,
        Long senderId,
        // NEW: OpaqueIdCodec token for senderId -- the admin chat view's
        // sender-name link uses this instead, so it never puts a raw
        // database id in a /admin/users/{...} URL.
        String senderProfileToken,
        String senderUsername,
        String content,
        LocalDateTime sentAt
) {
}
