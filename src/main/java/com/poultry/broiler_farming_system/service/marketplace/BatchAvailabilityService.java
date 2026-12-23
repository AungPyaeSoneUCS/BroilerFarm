// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/marketplace/BatchAvailabilityService.java
//
// CHANGES:
//   P0  fitsInBatch(batch, quantity, excludingOrderId) -- NEW third argument.
//       The old two-arg form subtracted the order being accepted from the pool
//       it was then compared against, so any offer order for more than half the
//       flock was impossible to accept. The two-arg form is kept as a
//       delegating overload for the submit-time callers, which have no order.
//   P0  requireSellableBatch(batch) / isSellable(batch) -- NEW. Asserts the
//       batch is ACTIVE and started. The order paths never checked this, so the
//       [40, 50] window documented below did not actually close.
//   P0  retireListings(batch) -- NEW, unconditional. closeListingsIfSoldOut now
//       delegates to it. Cycle-end completion needs to retire listings on a
//       batch that is NOT sold out, which the sold-out-guarded method cannot do.
//   P2  physicalCount now distinguishes "log exists but the count is null" from
//       "no log at all" instead of silently falling back to the initial count
//       and discarding recorded mortality.
// ============================================================================
package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BuyRequestOffer;
import com.poultry.broiler_farming_system.entity.DailyLog;
import com.poultry.broiler_farming_system.entity.Farm;
import com.poultry.broiler_farming_system.entity.SalesPost;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.OfferStatus;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.repository.BuyRequestOfferRepository;
import com.poultry.broiler_farming_system.repository.DailyLogRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.OfflineSaleRepository;
import com.poultry.broiler_farming_system.repository.SalesPostRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/**
 * The single answer to "how many birds can this ကြက်ခြံ still sell?".
 *
 * <p>Every route that can commit birds has to agree on this number or a farmer
 * sells the same flock twice: the sell-post route (SalesPostServiceImpl), the
 * offer route (BuyRequestOfferServiceImpl), the accept-time re-check in
 * MarketplaceOrderServiceImpl, and the offline farm-gate sale
 * (BatchProfitServiceImpl). It used to live as a private method on
 * SalesPostServiceImpl only, which is why the offer form was quoting
 * {@code initialChickenCount} -- a number that never moves.
 *
 * <h2>What counts as committed</h2>
 *
 * <p>Four buckets are summed by {@link #committedCount(Long)}: live sell
 * posts, checked-out offer orders awaiting the seller, accepted orders, and
 * farm-gate sales. They are mutually exclusive by construction -- see each
 * repository query for why its status filter cannot overlap the next one's.
 *
 * <p>A merely-PENDING buy-request offer is deliberately NOT one of the four.
 * An offer is a quote, not a listing -- the farmer has not taken those birds
 * off any other channel by making it, and should not be blocked from an
 * offline farm-gate sale, another sell post, or another offer while a buyer
 * has simply not yet responded. The reservation is made at CHECKOUT instead:
 * {@code MarketplaceOrderServiceImpl.placeOrderFromOffer} re-checks
 * {@link #sellableCount(Batch)} for the offer's own quantity, under the same
 * batch lock, at the moment the buyer accepts and pays -- which is also the
 * moment the birds move into the "checked-out offer order" bucket below. A
 * buyer who accepts an offer the farmer has since sold elsewhere gets a clean
 * checkout failure instead of a silently double-sold bird.
 *
 * <h2>Deliberate deviation from "initial birds"</h2>
 *
 * <p>The physical base is the latest daily log's remaining count, NOT
 * {@code initialChickenCount}, falling back to the initial count only when no
 * log exists yet. Counting from the initial figure would ignore mortality and
 * let a farmer sell birds that have died. The trade-off is that once birds are
 * physically collected and the farmer logs the lower remaining count, that drop
 * and the order/offline deduction briefly overlap, so this reads LOW for a
 * while. Under-reporting is the safe direction for a guard whose whole job is
 * to prevent over-selling.
 *
 * <h2>Locking is the CALLER's job</h2>
 *
 * <p>Nothing in this class takes a lock. Every number it returns is a snapshot
 * that a concurrent transaction can invalidate the instant it is read, so a
 * caller that VALIDATES against one of these figures and then WRITES must hold
 * {@code BatchRepository.findByIdForUpdate(batchId)} for the span of both.
 * Reading without the lock is fine for display; validating without it is the
 * over-sell race. See that repository method for the lock-ordering rule.
 */
@Service
@RequiredArgsConstructor
public class BatchAvailabilityService {

    private static final Logger log = LoggerFactory.getLogger(BatchAvailabilityService.class);

    private final DailyLogRepository dailyLogRepository;
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final OfflineSaleRepository offlineSaleRepository;
    private final SalesPostRepository salesPostRepository;
    private final BuyRequestOfferRepository buyRequestOfferRepository;
    // Age is a milestone input (day 40 selling window, day 50 cycle end), so it
    // must be simulatable. See ClockConfig.
    private final Clock clock;

    /**
     * Flock age, in days, before any bird from a batch may be sold or listed.
     *
     * <p>Set in application.properties as {@code app.batch.min-sell-age-days};
     * change it there, not here, so the value is the same for every route. The
     * default below only applies if that property is missing entirely.
     *
     * <p>WHY IT MUST STAY BELOW 50. The cycle is a fixed 50 days
     * (BatchServiceImpl.FIXED_CYCLE_DURATION_DAYS), and on day 50
     * PremiumExpiryCronJob auto-completes the batch, flipping it out of
     * BatchStatus.ACTIVE. The sellable window is therefore
     * [minSellAgeDays, 50].
     *
     * <p>That window only genuinely closes because of
     * {@link #requireSellableBatch(Batch)}. Until this revision the claim that
     * "every sell route already refuses a non-ACTIVE batch" was true of the
     * three CREATE routes and false of all three ORDER routes: an APPROVED post
     * with stock on a day-50-completed batch stayed in the public feed, and
     * buyers kept ordering against it. Cycle-end completion now also retires
     * the listings ({@link #retireListings(Batch)}), and the order routes now
     * assert the batch is still ACTIVE. Both halves are needed -- retirement
     * cannot catch a batch completed while the app was down.
     */
    @Value("${app.batch.min-sell-age-days:40}")
    private int minSellAgeDays;

    /**
     * The batch's physical bird count: what the farmer last recorded as still
     * alive, or the initial count when they have not logged a day yet.
     *
     * <p>Kept separate from the commitments below because the two have
     * different owners. A daily log is the farmer's own record of the flock
     * (remaining count, mortality); silently editing it when an order is
     * accepted would corrupt the mortality figures every other report derives
     * from. So the physical count stays the farmer's to record, and the
     * marketplace subtracts its own committed stock on top of it.
     *
     * @return null when the batch has no bird count on record at all.
     */
    @Transactional(readOnly = true)
    public Integer physicalCount(Batch batch) {
        if (batch == null) return null;
        DailyLog latest = dailyLogRepository.findTopByBatchIdOrderByLogDateDesc(batch.getId()).orElse(null);
        if (latest == null) {
            return batch.getInitialChickenCount();
        }
        // total_remaining_chicken_count is NOT NULL in the schema, so this is
        // only reachable for a hand-inserted or partially-migrated row. It is
        // spelled out rather than left to Optional.map(...).orElse(...) because
        // that idiom silently treats a null count as "no log at all" and falls
        // back to the INITIAL count -- discarding every death recorded so far
        // and OVER-reporting how many birds are available to sell. Returning
        // null instead makes the batch read as "unknown", which every gate here
        // already treats as zero. LiveStockResolver would have NPE'd on the
        // same row; same data, two different wrong answers.
        Integer remaining = latest.getTotalRemainingChickenCount();
        if (remaining == null) {
            log.warn("Daily log {} on batch {} has a null remaining count; treating the batch's "
                            + "physical count as UNKNOWN rather than falling back to the initial count.",
                    latest.getId(), batch.getId());
            return null;
        }
        return remaining;
    }

    /**
     * Every bird this batch has already promised to someone, across all four
     * channels. See the class javadoc for why each one has to be in here, why
     * a merely-PENDING buy-request offer is deliberately NOT one of them, and
     * why the four cannot double-count each other.
     */
    @Transactional(readOnly = true)
    public int committedCount(Long batchId) {
        return salesPostRepository.sumLiveQuantityByBatchId(batchId)              // listed online
                + marketplaceOrderRepository.sumOpenOfferOrderQuantityByBatchId(batchId) // offer checked out, seller yet to accept
                + marketplaceOrderRepository.sumAcceptedQuantityByBatchId(batchId)       // sold online
                + offlineSaleRepository.sumQuantityByBatchId(batchId);            // sold at the farm gate
    }

    /**
     * Day 1 is the batch's start date, not the day after it -- the same
     * convention PremiumExpiryCronJob.lastDayOfCycle() already counts by, so
     * "day 47" means the same thing on the sell gate and the farmer's batch
     * card.
     *
     * @return null for a batch that has never been started, which callers must
     *         treat as "age unknown", not as day 0.
     */
    @Transactional(readOnly = true)
    public Integer ageInDays(Batch batch) {
        if (batch == null || batch.getStartDate() == null) return null;
        // Clock-driven, so app.time.override can put a batch at day 40 or day 50
        // and exercise the selling window without touching the machine's clock.
        return (int) ChronoUnit.DAYS.between(batch.getStartDate(), LocalDate.now(clock)) + 1;
    }

    /** True once the flock has reached the configured minimum selling age. */
    @Transactional(readOnly = true)
    public boolean isOldEnoughToSell(Batch batch) {
        Integer age = ageInDays(batch);
        // Unknown age blocks the sale, the same way an unknown bird count does
        // in sellableCount(). A batch with no start date has not begun rearing,
        // so there is nothing grown enough to sell.
        return age != null && age >= minSellAgeDays;
    }

    /**
     * Throws unless the flock has reached selling age. Called by every route
     * that can commit birds, for the same reason they all share
     * {@link #sellableCount(Batch)}: a gate enforced in three of four places is
     * not a gate.
     */
    @Transactional(readOnly = true)
    public void requireOldEnoughToSell(Batch batch) {
        if (isOldEnoughToSell(batch)) return;

        Integer age = ageInDays(batch);
        String label = displayLabelOf(batch);
        if (age == null) {
            throw new InvalidRequestStateException(
                    "'" + label + "' သည် စတင်မွေးမြူခြင်း မရှိသေးပါ။ ရောင်းချ၍ မရသေးပါ။");
        }
        throw new InvalidRequestStateException(
                "'" + label + "' သည် ယခု " + age + " ရက်သားသာ ရှိပါသေးသည်။ "
                        + minSellAgeDays + " ရက်ပြည့်မှသာ ရောင်းချနိုင်ပါမည်။ "
                        + "(ကျန် " + (minSellAgeDays - age) + " ရက်)");
    }

    // ---- the OTHER half of the selling window --------------------------------

    /**
     * True while the batch is a live run that birds may still be committed out
     * of: ACTIVE and actually started.
     *
     * <p>This is the upper bound of the selling window, as
     * {@link #isOldEnoughToSell(Batch)} is the lower one. A COMPLETED batch is
     * either sold out or past day 50; either way there is nothing left to
     * promise.
     */
    @Transactional(readOnly = true)
    public boolean isSellable(Batch batch) {
        return batch != null
                && Boolean.TRUE.equals(batch.getIsStarted())
                && batch.getStatus() == BatchStatus.ACTIVE;
    }

    /**
     * Throws unless the batch is still a live run.
     *
     * <h2>Why this had to be added, and where</h2>
     *
     * <p>The three CREATE routes (sell post, offer, offline sale) already
     * refused a non-ACTIVE batch inline. The three ORDER routes did not, and
     * that is where the day-50 window leaked: {@code listPosts()} filtered on
     * post status and quantity but never on the backing batch, so an APPROVED
     * post on a batch completed at day 50 stayed on the public feed
     * indefinitely, {@code placeOrder} accepted orders against it, and
     * {@code accept} approved them. Birds "sold" at day 90 out of a run that
     * ended at day 50.
     *
     * <p>Call it from: listPosts (as a filter), placeOrder,
     * placeOrderFromOffer, and accept.
     */
    @Transactional(readOnly = true)
    public void requireSellableBatch(Batch batch) {
        if (isSellable(batch)) return;

        if (batch == null) {
            throw new InvalidRequestStateException(
                    "ဤကြော်ငြာအတွက် ကြက်ခြံ သတ်မှတ်ထားခြင်း မရှိသဖြင့် အော်ဒါ မတင်နိုင်ပါ။");
        }
        if (!Boolean.TRUE.equals(batch.getIsStarted())) {
            throw new InvalidRequestStateException(
                    "'" + displayLabelOf(batch) + "' သည် စတင်မွေးမြူခြင်း မရှိသေးပါ။ အော်ဒါ မတင်နိုင်ပါ။");
        }
        throw new InvalidRequestStateException(
                "'" + displayLabelOf(batch) + "' ၏ မွေးမြူမှုကာလ ပြီးဆုံးသွားပါပြီ။ "
                        + "ဤကြက်ခြံမှ ကြက်များကို ဆက်လက် ရောင်းချ၍ မရတော့ပါ။");
    }

    /**
     * Current sellable bird count: the physical flock minus everything already
     * committed. This is the number every "can you sell this many?" gate in the
     * app is decided against, so widening or narrowing it here changes all of
     * them at once -- which is the point.
     *
     * @return null when the batch has no bird count on record at all; callers
     *         treat that as "unknown", not as zero.
     */
    @Transactional(readOnly = true)
    public Integer availableCount(Batch batch) {
        if (batch == null) return null;
        Integer physical = physicalCount(batch);
        if (physical == null) return null;
        return Math.max(0, physical - committedCount(batch.getId()));
    }

    /**
     * Same as {@link #availableCount(Batch)} but never null -- an unknown count
     * becomes 0. For the validation paths, where "we don't know how many birds
     * are in there" must block a sale rather than wave it through.
     */
    @Transactional(readOnly = true)
    public int sellableCount(Batch batch) {
        Integer available = availableCount(batch);
        return available == null ? 0 : available;
    }

    /**
     * Sellable count with one specific order's own reservation added back.
     *
     * <p>Only meaningful at ACCEPT time; see
     * {@link #fitsInBatch(Batch, int, Long)} for why it exists.
     */
    @Transactional(readOnly = true)
    public int sellableCountExcludingOrder(Batch batch, Long excludingOrderId) {
        if (batch == null) return 0;
        Integer physical = physicalCount(batch);
        if (physical == null) return 0;

        int committed = committedCount(batch.getId());
        if (excludingOrderId != null) {
            // Adds back ONLY if that order is currently in the committed sum
            // (PENDING and offer-backed). The query returns 0 otherwise, so
            // passing an id that is already ACCEPTED, or one belonging to a
            // sell post, changes nothing -- which is what makes a retry or a
            // double-submit safe.
            committed -= marketplaceOrderRepository.openOfferOrderQuantity(excludingOrderId);
        }
        return Math.max(0, physical - Math.max(0, committed));
    }

    /**
     * Birds left to actually hand over: the physical flock minus only the
     * commitments that represent a real SALE -- accepted orders, checked-out
     * offer orders, and offline farm-gate sales.
     *
     * <p>Deliberately excludes live sell posts, which {@link #availableCount(Batch)}
     * does subtract (a PENDING buy-request offer is excluded from both -- see
     * the class javadoc). That difference is the whole reason this method
     * exists: a batch of 100 with one live 100-bird post has an availableCount
     * of 0, but it is not sold out -- nothing has been sold, and zeroing that
     * post because of its own reservation would delete a perfectly good
     * listing the moment it was created. Sold-out has to mean "no birds left
     * to deliver", so it is measured against sales only.
     *
     * @return 0 for a batch with no bird count on record, same "unknown blocks
     *         the sale" convention as {@link #sellableCount(Batch)}.
     */
    @Transactional(readOnly = true)
    public int deliverableCount(Batch batch) {
        if (batch == null) return 0;
        Integer physical = physicalCount(batch);
        if (physical == null) return 0;
        return Math.max(0, physical - soldCount(batch.getId()));
    }

    /** Birds actually sold, by any of the three sale channels. */
    private int soldCount(Long batchId) {
        return marketplaceOrderRepository.sumAcceptedQuantityByBatchId(batchId)
                + marketplaceOrderRepository.sumOpenOfferOrderQuantityByBatchId(batchId)
                + offlineSaleRepository.sumQuantityByBatchId(batchId);
    }

    /** True once the batch has no birds left to deliver. */
    @Transactional(readOnly = true)
    public boolean isSoldOut(Batch batch) {
        return deliverableCount(batch) <= 0;
    }

    /**
     * The stricter sold-out test, and the ONLY one safe to auto-complete a
     * batch on. Use {@link #isSoldOut(Batch)} for sell gates; use this for
     * anything that permanently ends a batch's life.
     *
     * <p>The difference is what "unknown" means. {@link #isSoldOut(Batch)}
     * inherits {@link #deliverableCount(Batch)}'s convention that an unknown
     * bird count is 0, because for a sell gate "we don't know how many birds
     * are in there" must block the sale. That convention is actively dangerous
     * here: it makes every batch with no {@code initialChickenCount} and no
     * daily log read as sold out from the instant it is created, and
     * auto-completion would then close batches that never had a bird in them --
     * cancelling their alarms and demoting the farmer to FREE before they had
     * started farming. Refusing a sale on bad data is recoverable; ending a
     * paid-for batch run on bad data is not.
     *
     * <p>So this one requires positive evidence on all three counts:
     * <ol>
     *   <li>the batch is ACTIVE and actually started -- an approved-but-not-yet-
     *       started batch is waiting, not finished;</li>
     *   <li>a physical bird count exists at all (null means unknown, and
     *       unknown is not zero);</li>
     *   <li>nothing is left to deliver.</li>
     * </ol>
     *
     * <p>A flock wiped out entirely by mortality DOES satisfy this -- physical
     * count 0 with nothing sold -- and that is intended. The run is over either
     * way, and the farmer should stop being asked for medicine and mortality
     * records on a shed with no birds in it.
     */
    @Transactional(readOnly = true)
    public boolean isSoldOutForCompletion(Batch batch) {
        if (!isSellable(batch)) {
            return false;
        }
        Integer physical = physicalCount(batch);
        if (physical == null) return false;

        return physical - soldCount(batch.getId()) <= 0;
    }

    /**
     * Takes every live sell post and open offer on a sold-out batch off the
     * marketplace. A no-op while the batch still has birds to deliver.
     *
     * <p>Call this after ANY path that sells birds -- accepting an order, or
     * recording an offline farm-gate sale. Without it, emptying a batch through
     * one channel leaves the other channel's listings up: birds sold at the
     * gate did not touch the online posts at all, and an order accepted against
     * post A left post B on the same batch advertising stock that no longer
     * existed.
     *
     * @return how many posts and offers were retired, for the caller's log.
     */
    public int closeListingsIfSoldOut(Batch batch) {
        if (batch == null || !isSoldOut(batch)) return 0;
        return retireListings(batch, "sold out");
    }

    /**
     * Retires every live listing on a batch UNCONDITIONALLY, whatever the
     * reason.
     *
     * <h2>Why this exists separately from closeListingsIfSoldOut</h2>
     *
     * <p>Cycle-end completion needs to pull listings off a batch that is NOT
     * sold out -- it still has birds, they are just past day 50 and the run is
     * over. {@link #closeListingsIfSoldOut(Batch)} refuses to touch such a
     * batch by design, so calling it from the day-50 sweep would silently do
     * nothing, which is exactly the state that left completed batches
     * advertising stock on the public feed indefinitely.
     *
     * <p>How each is retired:
     * <ul>
     *   <li>Sell posts are set to quantity 0. That is already this codebase's
     *       "sold out" signal -- SalesPostServiceImpl.listPosts() filters on it
     *       and MarketplaceOrderServiceImpl.accept() produces it the same way
     *       -- so the post drops out of the public feed while staying visible
     *       in the seller's own list and the admin audit trail.</li>
     *   <li>Open offers are WITHDRAWN, the existing terminal state for an offer
     *       the farmer can no longer honour. The buyer sees it disappear from
     *       their pending list rather than accepting a promise of birds that
     *       are no longer sellable.</li>
     * </ul>
     *
     * @param reason free text for the log line only; never used in a decision.
     * @return how many posts and offers were retired.
     */
    public int retireListings(Batch batch, String reason) {
        if (batch == null) return 0;

        Long batchId = batch.getId();
        List<SalesPost> livePosts = salesPostRepository.findLiveByBatchId(batchId);
        for (SalesPost post : livePosts) {
            post.setQuantity(0);
        }
        salesPostRepository.saveAll(livePosts);

        List<BuyRequestOffer> openOffers = buyRequestOfferRepository.findOpenByBatchId(batchId);
        for (BuyRequestOffer offer : openOffers) {
            offer.setStatus(OfferStatus.WITHDRAWN);
        }
        buyRequestOfferRepository.saveAll(openOffers);

        int retired = livePosts.size() + openOffers.size();
        if (retired > 0) {
            log.info("Batch {} -- {}; retired {} live sell post(s) and {} open offer(s).",
                    batchId, reason, livePosts.size(), openOffers.size());
        }
        return retired;
    }

    /** {@link #retireListings(Batch, String)} with a generic reason. */
    public int retireListings(Batch batch) {
        return retireListings(batch, "listings retired");
    }

    /**
     * Does {@code quantity} still fit in what this batch has left?
     *
     * <h2>The excludingOrderId argument, and the bug it fixes</h2>
     *
     * <p>{@link #committedCount(Long)} includes
     * {@code sumOpenOfferOrderQuantityByBatchId}, which counts PENDING
     * offer-backed orders -- i.e. it counts the very order a seller is trying
     * to accept. The old two-argument form therefore subtracted the order's own
     * quantity from the pool it then compared that quantity against:
     *
     * <pre>
     *   batch of 100, one 100-bird offer order
     *     committedCount  = 100   (the order itself)
     *     sellableCount   = 0
     *     fitsInBatch(100) -> 100 &lt;= 0 -> FALSE
     *     seller is told "only 0 birds remain" and can never accept it
     * </pre>
     *
     * <p>Any offer order for more than half the flock failed the same way, with
     * a message that made no sense to the seller and no way out. Passing the
     * order's own id adds its reservation back, so the comparison is "does this
     * order still fit in what is left BESIDES itself".
     *
     * <p>Safe to call twice: the underlying query returns 0 for an order that is
     * no longer PENDING, so a retry after the flip to ACCEPTED adds nothing back
     * and the check still holds.
     *
     * <p>Reminder -- this reads an unlocked snapshot. The caller must be holding
     * {@code BatchRepository.findByIdForUpdate(batchId)} across both this check
     * and the write it guards.
     *
     * @param excludingOrderId the order being accepted, or null at submit time
     *                         when no order exists yet.
     */
    @Transactional(readOnly = true)
    public boolean fitsInBatch(Batch batch, int quantity, Long excludingOrderId) {
        return quantity <= sellableCountExcludingOrder(batch, excludingOrderId);
    }

    /**
     * Submit-time form: no order exists yet, so nothing is excluded.
     *
     * <p>Kept as an overload rather than deleted so the create-side callers
     * (sell post, offer, offline sale) read cleanly. Do NOT use this at accept
     * time -- that is the double-count above.
     */
    @Transactional(readOnly = true)
    public boolean fitsInBatch(Batch batch, int quantity) {
        return fitsInBatch(batch, quantity, null);
    }

    /**
     * ကြက်ခြံအမည် for a batch. Prefers the farm's live name over
     * {@code batch.batchName}, which is only a copy taken at batch creation and
     * goes stale on a rename.
     */
    @Transactional(readOnly = true)
    public String farmNameOf(Batch batch) {
        if (batch == null) return null;
        Farm farm = batch.getFarm();
        if (farm != null && StringUtils.hasText(farm.getFarmName())) {
            return farm.getFarmName();
        }
        return StringUtils.hasText(batch.getBatchName()) ? batch.getBatchName() : null;
    }

    /** farmNameOf with the "Batch #n" fallback the dropdown labels need. */
    @Transactional(readOnly = true)
    public String displayLabelOf(Batch batch) {
        String name = farmNameOf(batch);
        if (StringUtils.hasText(name)) return name;
        return "Batch #" + batch.getBatchNumber();
    }

    /**
     * The farm's exact address, street-level to broadest: {@code address} is
     * the free-text house/street entry, the rest are the structured
     * subdivisions above it. {@code region} is left out on purpose -- both the
     * sell-post and offer batch pickers already return it as its own field,
     * and repeating it here would duplicate it inside the very string the
     * frontend copies into the "exact address" box.
     *
     * <p>Shared by both batch pickers (SalesPostServiceImpl.listSellableBatches
     * and BuyRequestOfferServiceImpl.listMyActiveBatches) so a farmer sees the
     * same address auto-filled whichever form they are creating.
     */
    @Transactional(readOnly = true)
    public String formatFarmAddress(Farm farm) {
        if (farm == null) return null;
        List<String> parts = new ArrayList<>();
        if (StringUtils.hasText(farm.getAddress())) parts.add(farm.getAddress());
        if (StringUtils.hasText(farm.getWardVillage())) parts.add(farm.getWardVillage());
        if (StringUtils.hasText(farm.getTownship())) parts.add(farm.getTownship());
        if (StringUtils.hasText(farm.getDistrict())) parts.add(farm.getDistrict());
        return parts.isEmpty() ? null : String.join("၊ ", parts);
    }
}
