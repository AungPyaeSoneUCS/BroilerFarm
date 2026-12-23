package com.poultry.broiler_farming_system.dto.feedback;

import java.util.List;

// The admin dashboard's feedback panel: a capped slice of the newest pending
// tickets plus the full pending count, so the panel can render "View all (+N)"
// without a second request or a full ticket download.
public record PendingFeedbackFeedResponse(
        List<FeedbackTicketResponse> items,
        long totalPending
) {
}
