package com.poultry.broiler_farming_system.dto.marketplace;

import java.util.List;

// The admin dashboard's "recent user posts" panel. Sales posts and buy
// requests stay in separate lists (their admin DTOs differ) and each is
// already capped at the requested limit; the caller merges them by date and
// keeps the newest `limit`. totalPending counts both kinds, so the panel can
// render "View all (+N)" without downloading the whole moderation queue.
public record PendingPostsFeedResponse(
        List<AdminSalesPostResponse> salesPosts,
        List<AdminBuyRequestResponse> buyRequests,
        long totalPending
) {
}
