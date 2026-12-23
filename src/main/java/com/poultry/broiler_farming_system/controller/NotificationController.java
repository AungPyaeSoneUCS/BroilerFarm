package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.notification.NotificationResponse;
import com.poultry.broiler_farming_system.dto.notification.UnreadCountResponse;
import com.poultry.broiler_farming_system.entity.enums.NotificationType;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Any authenticated user can list/read their own notifications here. No
// SecurityConfig rule needed -- falls through to the default
// anyRequest().authenticated(), and every method is scoped to the caller's
// own id, never a path parameter, so there's nothing to authorize per-role.
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public Page<NotificationResponse> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return notificationService.listForUser(principal.getId(), pageable);
    }

    @GetMapping("/unread-count")
    public UnreadCountResponse unreadCount(@AuthenticationPrincipal UserPrincipal principal) {
        return new UnreadCountResponse(notificationService.unreadCount(principal.getId()));
    }

    @PostMapping("/{id}/read")
    public NotificationResponse markAsRead(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        return notificationService.markAsRead(principal.getId(), id);
    }

    // Scoped unread count -- e.g. the guest "ပိုစ့်နှင့်အော်ဒါများ" tab bell
    // watches only BUY_REQUEST_OFFER_RECEIVED / BUY_REQUEST_APPROVED /
    // BUY_REQUEST_REJECTED, not every notification type this user might also
    // have (a payment approval, say). types is just a filter on the caller's
    // own rows -- no cross-user data is reachable through it.
    @GetMapping("/unread-count-by-type")
    public UnreadCountResponse unreadCountByType(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam List<NotificationType> types) {
        return new UnreadCountResponse(notificationService.countUnreadByTypes(principal.getId(), types));
    }

    // The "I've seen these" counterpart -- called once the UI a scoped bell
    // above points at is actually opened (e.g. the buyer opening the Posts
    // tab), same idea as MarketplaceOrderController's buyer/mark-seen.
    @PostMapping("/mark-read-by-type")
    public void markReadByType(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody List<NotificationType> types) {
        notificationService.markReadByTypes(principal.getId(), types);
    }
}
