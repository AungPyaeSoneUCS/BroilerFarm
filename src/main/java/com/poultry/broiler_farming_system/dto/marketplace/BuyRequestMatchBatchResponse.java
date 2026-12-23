package com.poultry.broiler_farming_system.dto.marketplace;

/**
 * One of the seller's ACTIVE + started ကြက်ခြံ, offered in the farm selector on
 * the offer form.
 *
 * <p>{@code remainingCount} is {@code BatchAvailabilityService.deliverableCount(batch)}:
 * the physical, mortality-adjusted flock minus birds ALREADY SOLD -- accepted
 * online orders, checked-out offer orders, and farm-gate (offline) sales.
 * This is what the picker's option label DISPLAYS, so a farmer sees the true,
 * up-to-date stock: reduced by real sales and deaths, but NOT by the mere
 * existence of a live sell post that has not sold anything yet, and not by
 * this farmer's OWN other PENDING offers either -- an offer is a quote, not a
 * claim on the birds, until a buyer actually accepts and pays for it (see
 * BatchAvailabilityService's class javadoc).
 *
 * <p>{@code availableCount} is the stricter, remaining-<em>sellable</em>
 * figure -- {@code remainingCount} minus those live posts too (see
 * {@code BatchAvailabilityService.availableCount}/{@code sellableCount}).
 * This field replaced a {@code chickenCount} that carried
 * {@code initialChickenCount}: a number that never moves, so the form told a
 * farmer they still had their day-one flock no matter how much of it they had
 * already sold. Kept for the eligibility/quantity checks below, not for
 * display -- see {@code remainingCount} for that.
 *
 * <p>Batches with zero left, or that have not yet reached
 * {@code BatchAvailabilityService.minSellAgeDays}, are still returned rather
 * than filtered out, so the farmer can see <em>why</em> they cannot offer from
 * that farm. The form disables them and the server refuses them
 * (submitOffer() calls {@code requireOldEnoughToSell} the same as the
 * sell-post route does) -- {@code sellableByAge} is what tells the disabled
 * option which of the two reasons applies.
 *
 * <p>{@code exactAddress} is the batch's farm address (see
 * {@code BatchAvailabilityService.formatFarmAddress}), copied into the offer
 * form's "exact address" box once a batch is chosen -- the same auto-fill the
 * sell-post form's batch picker already does with
 * {@code SellableBatchResponse.exactAddress}.
 */
public record BuyRequestMatchBatchResponse(
        Long batchId,
        // Display label: the farm's live name, falling back to the batch name
        // and then "Batch #n".
        String label,
        Integer remainingCount,
        Integer availableCount,
        boolean sellableByAge,
        String exactAddress
) {
}
