package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.Notification;
import com.poultry.broiler_farming_system.entity.enums.NotificationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Backs "notify at most once per subject": the cost-variance warning is
    // computed every time the report is opened, so without this the farmer
    // would collect a fresh notification on every page refresh.
    boolean existsByRecipientIdAndTypeAndRelatedEntityId(
            Long recipientId, com.poultry.broiler_farming_system.entity.enums.NotificationType type,
            Long relatedEntityId);

    Page<Notification> findByRecipientIdOrderByCreatedAtDesc(Long recipientId, Pageable pageable);

    // recipient_id is NOT NULL with no ON DELETE CASCADE (see Notification's
    // own comment: a notification must survive its related_entity being
    // deleted, so that FK is deliberately not modeled at all -- but the
    // recipient FK IS real). AdminUserServiceImpl.deleteUser() must clear
    // this before deleting the user row, or MySQL rejects the delete with a
    // constraint violation on ANY user who has ever received a notification.
    void deleteByRecipientId(Long recipientId);

    long countByRecipientIdAndIsReadFalse(Long recipientId);

    // Ownership-checked lookup for markAsRead -- a user can only ever load
    // their own notification row, never another user's by guessing an id.
    Optional<Notification> findByIdAndRecipientId(Long id, Long recipientId);

    // Unread count scoped to a caller-chosen subset of types -- backs a
    // role-specific bell (e.g. the guest "ပိုစ့်နှင့်အော်ဒါများ" tab: new
    // offer / post approved / post rejected) without counting every unrelated
    // notification type this user might also have. See
    // NotificationService.countUnreadByTypes.
    long countByRecipientIdAndTypeInAndIsReadFalse(Long recipientId, Collection<NotificationType> types);

    // The "I've seen these" counterpart to the count above -- bulk-marks every
    // unread notification of the given types read in one statement, rather
    // than one markAsRead() round trip per row. See
    // NotificationService.markReadByTypes.
    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true " +
            "WHERE n.recipient.id = :recipientId AND n.type IN :types AND n.isRead = false")
    int markReadByRecipientIdAndTypeIn(@Param("recipientId") Long recipientId,
                                        @Param("types") Collection<NotificationType> types);
}
