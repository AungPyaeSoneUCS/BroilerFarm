package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.GroupChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface GroupChatMessageRepository extends JpaRepository<GroupChatMessage, Long> {

    List<GroupChatMessage> findByGroupChatIdOrderBySentAtAsc(Long groupChatId);

    long countByGroupChatId(Long groupChatId);

    Optional<GroupChatMessage> findTopByGroupChatIdOrderBySentAtDesc(Long groupChatId);

    void deleteBySenderId(Long senderId);

    // Unread count for one viewer: everyone else's messages sent after their
    // last read timestamp. Excludes the viewer's own messages -- sending a
    // message already implies having seen everything before it.
    long countByGroupChatIdAndSentAtAfterAndSenderIdNot(Long groupChatId, LocalDateTime after, Long viewerId);
}
