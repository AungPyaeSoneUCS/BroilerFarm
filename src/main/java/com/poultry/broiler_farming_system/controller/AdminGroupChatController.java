package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.groupchat.AdminGroupChatDetailResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.groupchat.GroupChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

// Admin-only moderation view over the single, system-wide group chat (see
// GroupChatService's Javadoc). Access is restricted to ROLE_ADMIN by the
// existing "/api/v1/admin/**" rule in SecurityConfig.
@RestController
@RequestMapping("/api/v1/admin/group-chats")
@RequiredArgsConstructor
public class AdminGroupChatController {

    private final GroupChatService groupChatService;

    // Also the only endpoint that exposes the member roster -- the
    // member-facing GET /api/v1/group-chats returns a count and no names.
    @GetMapping
    public AdminGroupChatDetailResponse getSharedGroup(@AuthenticationPrincipal UserPrincipal principal) {
        return groupChatService.getSharedGroupDetail(principal.getId());
    }

    // Edit the group's profile: rename it, replace its picture, or both.
    // Both parts are optional, but at least one must be present.
    //
    // POST rather than PUT even though this is an update: Tomcat only parses a
    // multipart body for POST unless allowCasualMultipartParsing is enabled on
    // the context, so a PUT here would arrive with no parts at all. Same reason
    // UserProfileController.uploadPhoto() is a POST.
    @PostMapping(value = "/profile", consumes = "multipart/form-data")
    public AdminGroupChatDetailResponse updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(value = "groupName", required = false) String groupName,
            @RequestParam(value = "photo", required = false) MultipartFile photo) {
        return groupChatService.updateSharedGroupProfile(principal.getId(), groupName, photo);
    }

    @DeleteMapping("/messages/{messageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long messageId,
            @RequestParam(required = false) String reason) {
        groupChatService.deleteMessage(principal.getId(), messageId, reason);
    }
}
