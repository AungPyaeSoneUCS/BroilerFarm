package com.poultry.broiler_farming_system.service.groupchat;

import com.poultry.broiler_farming_system.dto.groupchat.AdminGroupChatDetailResponse;
import com.poultry.broiler_farming_system.dto.groupchat.AdminGroupChatMemberResponse;
import com.poultry.broiler_farming_system.dto.groupchat.GroupChatMessageResponse;
import com.poultry.broiler_farming_system.dto.groupchat.GroupChatSummaryResponse;
import com.poultry.broiler_farming_system.dto.groupchat.SendGroupChatMessageRequest;
import com.poultry.broiler_farming_system.entity.GroupChat;
import com.poultry.broiler_farming_system.entity.GroupChatMember;
import com.poultry.broiler_farming_system.entity.GroupChatMemberId;
import com.poultry.broiler_farming_system.entity.GroupChatMessage;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.GroupChatMemberRepository;
import com.poultry.broiler_farming_system.repository.GroupChatMessageRepository;
import com.poultry.broiler_farming_system.repository.GroupChatRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.security.OpaqueIdCodec;
import com.poultry.broiler_farming_system.service.moderation.ContentModerationService;
import com.poultry.broiler_farming_system.service.storage.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class GroupChatServiceImpl implements GroupChatService {

    // Display name for the one system-wide group chat, created lazily the
    // first time anyone (Farmer or Admin) opens the feature.
    private static final String SHARED_GROUP_NAME = "Farmers' Lounge";

    // Sentinel "never read" timestamp for a member whose lastReadAt is still
    // null -- far enough in the past that every message ever sent counts as
    // unread, without risking a DB driver rejecting a truly extreme value
    // (e.g. LocalDateTime.MIN) as out of range for a DATETIME column.
    private static final LocalDateTime NEVER_READ = LocalDateTime.of(1970, 1, 1, 0, 0);

    // Enforced for every sender -- farmer and admin alike, since both send
    // through this one method (GroupChatController's REST path and
    // GroupChatWebSocketController's STOMP path both delegate here). Checked
    // against the TRIMMED content, matching what actually gets stored, so
    // trailing whitespace can't be blamed for tripping the limit.
    private static final int MAX_MESSAGE_LENGTH = 500;

    private final GroupChatRepository groupChatRepository;
    private final GroupChatMemberRepository groupChatMemberRepository;
    private final GroupChatMessageRepository groupChatMessageRepository;
    private final UserRepository userRepository;
    private final ContentModerationService contentModerationService;
    private final FileStorageService fileStorageService;
    private final OpaqueIdCodec opaqueIdCodec;

    @Override
    public GroupChatSummaryResponse getOrJoinSharedGroup(Long userId) {
        User user = getUser(userId);
        GroupChat group = resolveSharedGroup();
        GroupChatMember member = addMemberInternal(group, user);
        return toSummaryResponse(group, user, member);
    }

    @Override
    public GroupChatMessageResponse sendMessage(Long groupChatId, Long senderId, SendGroupChatMessageRequest request) {
        if (!StringUtils.hasText(request.content())) {
            throw new IllegalArgumentException("content is required.");
        }
        String content = request.content().trim();
        if (content.length() > MAX_MESSAGE_LENGTH) {
            throw new IllegalArgumentException(
                    "မက်ဆေ့ချ်သည် အက္ခရာ " + MAX_MESSAGE_LENGTH + " ထက် မပိုစေရပါ။ (Message must be " + MAX_MESSAGE_LENGTH + " characters or fewer.)");
        }

        GroupChat group = getGroup(groupChatId);
        User sender = getUser(senderId);
        requireMember(groupChatId, senderId);

        contentModerationService.moderate(sender, content);

        GroupChatMessage message = new GroupChatMessage();
        message.setGroupChat(group);
        message.setSender(sender);
        message.setContent(content);

        GroupChatMessage saved = groupChatMessageRepository.save(message);
        return toMessageResponse(saved);
    }

    // NOT readOnly: fetching the list is what marks it read (there is no
    // separate "mark read" button in the UI), and group-chat-page.js already
    // polls this endpoint every few seconds while the chat is open, so
    // lastReadAt keeps advancing to now() for as long as the farmer is
    // actually looking at the thread.
    @Override
    public List<GroupChatMessageResponse> listMessages(Long groupChatId, Long requesterId) {
        getGroup(groupChatId);
        GroupChatMember member = groupChatMemberRepository.findById(new GroupChatMemberId(groupChatId, requesterId))
                .orElseThrow(() -> new UnauthorizedActionException(
                        "You are not a member of group chat " + groupChatId + "."));

        List<GroupChatMessageResponse> messages = groupChatMessageRepository
                .findByGroupChatIdOrderBySentAtAsc(groupChatId).stream()
                .map(this::toMessageResponse)
                .toList();

        member.setLastReadAt(LocalDateTime.now());
        groupChatMemberRepository.save(member);

        return messages;
    }

    @Override
    public AdminGroupChatDetailResponse getSharedGroupDetail(Long adminId) {
        GroupChat group = resolveSharedGroup();
        syncEligibleMembers(group);

        // syncEligibleMembers just guaranteed this row exists for every
        // eligible admin, including the caller -- see addMemberInternal.
        groupChatMemberRepository.findById(new GroupChatMemberId(group.getId(), adminId))
                .ifPresent(member -> {
                    member.setLastReadAt(LocalDateTime.now());
                    groupChatMemberRepository.save(member);
                });

        return toDetailResponse(group);
    }

    // ADMIN ONLY. requireAdmin() is not redundant with the
    // "/api/v1/admin/**" rule in SecurityConfig -- it keeps the restriction
    // attached to the operation itself rather than to the one URL that
    // currently reaches it.
    @Override
    public AdminGroupChatDetailResponse updateSharedGroupProfile(Long adminId, String groupName, MultipartFile photo) {
        requireAdmin(adminId);
        GroupChat group = resolveSharedGroup();

        StringBuilder changes = new StringBuilder();

        if (StringUtils.hasText(groupName)) {
            group.setGroupName(groupName.trim());
            changes.append("name -> '").append(groupName.trim()).append("'");
        }

        if (photo != null && !photo.isEmpty()) {
            // Replace, don't accumulate: the previous picture is unreachable
            // the moment the column is overwritten, so dropping it here is
            // what keeps the upload directory from growing without bound.
            String previousUrl = group.getImageUrl();
            group.setImageUrl(fileStorageService.store(photo, "group-chat-photos", "group-" + group.getId()));
            if (StringUtils.hasText(previousUrl)) {
                fileStorageService.delete(previousUrl);
            }
            if (!changes.isEmpty()) changes.append("; ");
            changes.append("picture replaced");
        }

        if (changes.isEmpty()) {
            throw new IllegalArgumentException("Provide a new group name or a new picture.");
        }

        GroupChat saved = groupChatRepository.save(group);

        return toDetailResponse(saved);
    }

    @Override
    public void deleteMessage(Long adminId, Long messageId, String reason) {
        GroupChatMessage message = groupChatMessageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Message " + messageId + " was not found."));

        groupChatMessageRepository.delete(message);
    }

    // Deterministically resolves to the same row every time (see
    // GroupChatRepository.findFirstByOrderByIdAsc's Javadoc), creating it on
    // the very first call anyone ever makes. Owned by whichever ADMIN
    // account happens to exist first -- ownership here is only a required
    // FK on the entity, not a meaningful permission (every Admin can
    // moderate the shared group regardless of who "created" it).
    private GroupChat resolveSharedGroup() {
        return groupChatRepository.findFirstByOrderByIdAsc()
                .orElseGet(this::createSharedGroup);
    }

    private GroupChat createSharedGroup() {
        User owner = userRepository.findFirstByRole(UserRole.ADMIN)
                .orElseThrow(() -> new IllegalStateException(
                        "No ADMIN account exists yet to own the shared group chat."));
        GroupChat group = new GroupChat();
        group.setGroupName(SHARED_GROUP_NAME);
        group.setCreatedBy(owner);
        return groupChatRepository.save(group);
    }

    // NOTE: memberCount only -- no member names. Who is in the room is
    // admin-only information, served by getSharedGroupDetail().
    private GroupChatSummaryResponse toSummaryResponse(GroupChat group, User viewer, GroupChatMember viewerMembership) {
        GroupChatMessage lastMessage = groupChatMessageRepository
                .findTopByGroupChatIdOrderBySentAtDesc(group.getId())
                .orElse(null);
        LocalDateTime lastReadAt = viewerMembership.getLastReadAt() != null ? viewerMembership.getLastReadAt() : NEVER_READ;
        long unreadCount = groupChatMessageRepository
                .countByGroupChatIdAndSentAtAfterAndSenderIdNot(group.getId(), lastReadAt, viewer.getId());
        return new GroupChatSummaryResponse(
                group.getId(),
                group.getGroupName(),
                group.getImageUrl(),
                groupChatMemberRepository.countByIdGroupChatId(group.getId()),
                lastMessage != null ? lastMessage.getContent() : null,
                lastMessage != null ? lastMessage.getSentAt() : null,
                viewer.getRole() == UserRole.ADMIN,
                unreadCount);
    }

    private AdminGroupChatDetailResponse toDetailResponse(GroupChat group) {
        List<AdminGroupChatMemberResponse> members = groupChatMemberRepository.findByIdGroupChatId(group.getId()).stream()
                .map(member -> new AdminGroupChatMemberResponse(
                        member.getUser().getId(), opaqueIdCodec.encode(member.getUser().getId()),
                        member.getUser().getUsername(), member.getUser().getFullName()))
                .toList();

        List<GroupChatMessageResponse> messages = groupChatMessageRepository.findByGroupChatIdOrderBySentAtAsc(group.getId()).stream()
                .map(this::toMessageResponse)
                .toList();

        return new AdminGroupChatDetailResponse(
                group.getId(), group.getGroupName(), group.getImageUrl(),
                group.getCreatedDate(), members, messages);
    }

    private User requireAdmin(Long userId) {
        User user = getUser(userId);
        if (user.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "Only an admin can edit the group chat profile.");
        }
        return user;
    }

    // The roster is meant to mirror "every PAID Farmer + every Admin" (see
    // this class's Javadoc), not just whoever has personally opened the
    // chat before -- addMemberInternal only ever ran for the CALLER of
    // getOrJoinSharedGroup, so a farmer who paid but never opened the group
    // chat themselves was invisible here despite being fully eligible.
    // Run on every admin roster read rather than backfilled once, so a
    // role change (a farmer going PAID, or being banned) shows up on the
    // very next view with no separate sync job to maintain. addMemberInternal
    // is already an existsById-guarded no-op for anyone already a member,
    // so this is cheap once the roster has caught up.
    private void syncEligibleMembers(GroupChat group) {
        userRepository.findEligibleGroupChatMembers(List.of(UserRole.PAID, UserRole.ADMIN))
                .forEach(user -> addMemberInternal(group, user));
    }

    private GroupChatMember addMemberInternal(GroupChat group, User user) {
        GroupChatMemberId id = new GroupChatMemberId(group.getId(), user.getId());
        return groupChatMemberRepository.findById(id)
                .orElseGet(() -> {
                    GroupChatMember member = new GroupChatMember();
                    member.setId(id);
                    member.setGroupChat(group);
                    member.setUser(user);
                    return groupChatMemberRepository.save(member);
                });
    }

    private void requireMember(Long groupChatId, Long userId) {
        if (!groupChatMemberRepository.existsById(new GroupChatMemberId(groupChatId, userId))) {
            throw new UnauthorizedActionException(
                    "You are not a member of group chat " + groupChatId + ".");
        }
    }

    private GroupChat getGroup(Long groupChatId) {
        return groupChatRepository.findById(groupChatId)
                .orElseThrow(() -> new ResourceNotFoundException("Group chat " + groupChatId + " was not found."));
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " was not found."));
    }

    private GroupChatMessageResponse toMessageResponse(GroupChatMessage message) {
        return new GroupChatMessageResponse(
                message.getId(),
                message.getGroupChat().getId(),
                message.getSender().getId(),
                opaqueIdCodec.encode(message.getSender().getId()),
                message.getSender().getUsername(),
                message.getContent(),
                message.getSentAt()
        );
    }
}
