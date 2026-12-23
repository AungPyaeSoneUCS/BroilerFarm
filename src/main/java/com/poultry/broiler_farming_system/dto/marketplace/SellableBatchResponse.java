package com.poultry.broiler_farming_system.dto.marketplace;

// One of the seller's ACTIVE + started batches, offered in the "select a
// farm/batch" dropdown when creating a sell post.
//
// remainingCount is BatchAvailabilityService.deliverableCount(batch): the
// physical, mortality-adjusted flock minus birds ALREADY SOLD -- accepted
// online orders, checked-out offer orders, and farm-gate (offline) sales.
// This is what the picker DISPLAYS, so a farmer sees the true, up-to-date
// stock: reduced by real sales and deaths, but NOT by the mere existence of
// a live sell post that has not sold anything yet, and not by a PENDING
// buy-request offer either -- an offer is a quote, not a claim on the birds,
// until the buyer actually accepts and pays (see BatchAvailabilityService's
// class javadoc).
//
// availableCount is the stricter figure -- remainingCount minus those live
// posts too (see BatchAvailabilityService.availableCount). The sell-post
// quantity may not exceed THIS figure; it exists purely to stop a second
// post from re-listing birds the first one already claimed, and is kept for
// that validation, not for display.
//
// region / exactAddress come from the batch's own Farm (Farm.region /
// district+township+wardVillage+address), not from any license directly --
// a farm's region defaults from its license's region at creation but can be
// overridden, so the farm is the authoritative "where is this batch"
// answer. The frontend uses region to filter this list down to the region
// the farmer picked (itself sourced from their license data), and copies
// exactAddress into the sell-post's address field once a batch is chosen.
// Both are null for a batch whose farm carries none of that data.
public record SellableBatchResponse(
        Long batchId,
        String label,
        Integer remainingCount,
        Integer availableCount,
        String region,
        String exactAddress
) {
}
