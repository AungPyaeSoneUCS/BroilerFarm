package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "group_chat_members")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class GroupChatMember {

    @EqualsAndHashCode.Include
    @EmbeddedId
    @Builder.Default
    private GroupChatMemberId id = new GroupChatMemberId();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("groupChatId")
    @JoinColumn(name = "group_chat_id", nullable = false)
    @ToString.Exclude
    private GroupChat groupChat;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("userId")
    @JoinColumn(name = "user_id", nullable = false)
    @ToString.Exclude
    private User user;

    // Null means "never opened the chat" -- GroupChatServiceImpl treats that
    // as an epoch far enough in the past that every message ever sent counts
    // as unread. Advanced to now() every time this member's client fetches
    // messages (see GroupChatServiceImpl.markRead), not just on an explicit
    // "mark read" click -- there is no such button in the UI.
    @Column(name = "last_read_at")
    private LocalDateTime lastReadAt;
}
