package com.poultry.broiler_farming_system.dto.feedback;

import com.poultry.broiler_farming_system.entity.enums.TicketStatus;

public record UpdateFeedbackTicketStatusRequest(
        TicketStatus status,
        String rejectReason // Admin ရဲ့ Reply စာသား (သို့မဟုတ် Reject Reason)
) {
}