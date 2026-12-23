package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.feedback.FeedbackTicketResponse;
import com.poultry.broiler_farming_system.dto.feedback.PendingFeedbackFeedResponse;
import com.poultry.broiler_farming_system.dto.feedback.UpdateFeedbackTicketStatusRequest;
import com.poultry.broiler_farming_system.entity.enums.TicketStatus;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.feedback.FeedbackTicketService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Admin-only view over all feedback tickets. Access is restricted to
// ROLE_ADMIN by the existing "/api/v1/admin/**" rule in SecurityConfig.
@RestController
@RequestMapping("/api/v1/admin/feedback-tickets")
@RequiredArgsConstructor
public class AdminFeedbackController {

    private final FeedbackTicketService feedbackTicketService;

    // Default page size for the admin dashboard's feedback panel -- it shows a
    // short preview and links to this page for the rest.
    private static final int DEFAULT_DASHBOARD_LIMIT = 3;

    /**
     * One page of the feedback list, newest first.
     *
     * Returns a Spring Data Page envelope (content / totalElements / totalPages
     * / number / size), which is what the shared front-end pager consumes in
     * its "server mode" -- see admin-pagination.js#renderPage.
     *
     * @param status optional filter; omit for every status. Spring converts the
     *               raw query value to the enum, so a bad value is a 400 rather
     *               than a silently empty page. The page omits the parameter
     *               entirely for its "အားလုံး" tab.
     */
    @GetMapping
    public Page<FeedbackTicketResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(required = false) TicketStatus status) {
        return feedbackTicketService.listAll(status, page, size);
    }

    // Dashboard panel feed: the newest PENDING tickets only, capped at
    // ?limit= (3 by default), plus the total pending count for "View all".
    @GetMapping("/pending")
    public PendingFeedbackFeedResponse listPending(
            @RequestParam(defaultValue = "" + DEFAULT_DASHBOARD_LIMIT) int limit) {
        return new PendingFeedbackFeedResponse(
                feedbackTicketService.listRecentByStatus(TicketStatus.PENDING, limit),
                feedbackTicketService.countByStatus(TicketStatus.PENDING));
    }

    // adminId is the authenticated caller (SecurityConfig requires ROLE_ADMIN
    // here) -- see UpdateFeedbackTicketStatusRequest.
    // e.g. { "status": "RESOLVED" }
    @PostMapping("/{ticketId}/status")
    public FeedbackTicketResponse updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long ticketId,
            @RequestBody UpdateFeedbackTicketStatusRequest request) {
        return feedbackTicketService.updateStatus(ticketId, principal.getId(), request);
    }
}