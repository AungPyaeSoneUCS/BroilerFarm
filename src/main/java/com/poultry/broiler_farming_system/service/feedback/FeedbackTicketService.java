package com.poultry.broiler_farming_system.service.feedback;

import com.poultry.broiler_farming_system.dto.feedback.CreateFeedbackTicketRequest;
import com.poultry.broiler_farming_system.dto.feedback.FeedbackTicketResponse;
import com.poultry.broiler_farming_system.dto.feedback.UpdateFeedbackTicketStatusRequest;
import com.poultry.broiler_farming_system.entity.enums.TicketStatus;
import org.springframework.data.domain.Page;

import java.util.List;

public interface FeedbackTicketService {

    // Any authenticated user files a ticket about themselves. Always lands
    // as PENDING.
    FeedbackTicketResponse create(Long userId, CreateFeedbackTicketRequest request);

    // The caller's own tickets, most recent first.
    List<FeedbackTicketResponse> listMine(Long userId);

    /**
     * One page of the admin feedback list, newest first.
     *
     * Paged in the database rather than in the browser: the admin page used to
     * fetch every ticket ever filed on each load and slice it client-side,
     * which grows without bound as the table does.
     *
     * @param status filter, or null for every status
     * @param page   zero-based page index; negative values are treated as 0
     * @param size   rows per page; non-positive falls back to the default of 5,
     *               and anything larger than the internal cap is clamped so a
     *               hand-edited ?size= cannot request the whole table
     */
    Page<FeedbackTicketResponse> listAll(TicketStatus status, int page, int size);

    // The newest `limit` tickets in the given status. Backs the admin
    // dashboard panel, which deliberately shows only a handful and links to
    // the full Feedback page for the rest.
    List<FeedbackTicketResponse> listRecentByStatus(TicketStatus status, int limit);

    long countByStatus(TicketStatus status);

    FeedbackTicketResponse updateStatus(Long ticketId, Long adminId, UpdateFeedbackTicketStatusRequest request);
}
