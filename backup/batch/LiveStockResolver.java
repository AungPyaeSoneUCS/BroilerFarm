package com.poultry.broiler_farming_system.service.batch;

import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.DailyLog;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.DailyLogRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.OfflineSaleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;

/**
 * Single choke point for "how many birds are alive in this batch right now".
 *
 * <p>Extracted from MedicineEstimationServiceImpl, which owned the only
 * implementation of this rule and still delegates here -- the dosage
 * calculation and the live-stock panel must never be able to disagree about a
 * flock size, because they are read side by side on the same screen.
 *
 * <p>The rule, unchanged from where it came from: the most recent
 * {@link DailyLog} wins. There is deliberately no "today only" restriction --
 * a farmer who has not logged yet today still has a flock, and refusing to
 * name a number would stop dosage calculation dead. Instead the resolution
 * carries {@code logMissingToday} so callers can label a figure as based on
 * older data rather than silently presenting it as current.
 */
@Component
@RequiredArgsConstructor
public class LiveStockResolver {

    private final DailyLogRepository dailyLogRepository;
    // "Today" for the logMissingToday flag. Clock-driven so a simulated date
    // does not make every log look stale. See ClockConfig.
    private final Clock clock;
    // Needed only by the *Present* methods below. The plain tryResolve/resolve
    // pair deliberately does not touch these -- see resolvePresent's javadoc.
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final OfflineSaleRepository offlineSaleRepository;

    /**
     * @param count           birds currently alive.
     * @param sourceDate      the {@code log_date} that count came from, or null when it
     *                        came from the batch's initial count because no log exists yet.
     * @param logMissingToday true whenever the count did NOT come from today's own log --
     *                        either Day 1 before the first evening submission, or any later
     *                        day the farmer has not logged yet.
     */
    public record LiveStock(int count, LocalDate sourceDate, boolean logMissingToday) {
    }

    /**
     * Best available live count, or empty when the batch has neither a daily
     * log nor an initial chicken count -- i.e. there is genuinely no number to
     * report, as opposed to a number that happens to be zero.
     *
     * <p>Use this for display, where one unusable batch must not take out the
     * whole listing it appears in.
     */
    public Optional<LiveStock> tryResolve(Batch batch) {
        DailyLog latestLog = dailyLogRepository.findTopByBatchIdOrderByLogDateDesc(batch.getId()).orElse(null);
        if (latestLog != null) {
            boolean missingToday = !latestLog.getLogDate().equals(LocalDate.now(clock));
            return Optional.of(new LiveStock(
                    latestLog.getTotalRemainingChickenCount(), latestLog.getLogDate(), missingToday));
        }

        // No daily log has EVER been recorded -- normally Day 1, before the
        // farmer's evening submission. Fall back to the count entered when the
        // batch was created rather than reporting nothing at all.
        Integer initialCount = batch.getInitialChickenCount();
        return initialCount == null
                ? Optional.empty()
                : Optional.of(new LiveStock(initialCount, null, true));
    }

    /**
     * Same as {@link #tryResolve} but throws rather than returning empty.
     *
     * <p>For callers that are about to compute something a wrong number would
     * make unsafe -- the medicine dosage calculation, above all. Guessing a
     * flock size there would produce a confidently wrong dose, so it fails
     * loudly instead.
     */
    public LiveStock resolve(Batch batch) {
        return tryResolve(batch).orElseThrow(() -> new ResourceNotFoundException(
                "Batch " + batch.getId() + " has no daily log AND no initial chicken count recorded yet; "
                        + "cannot determine its live bird count."));
    }

    // ------------------------------------------------------------------
    // PRESENT count -- birds physically in the shed, i.e. still to be fed,
    // watered and dosed.
    // ------------------------------------------------------------------

    /**
     * Birds still standing in the shed: {@link #tryResolve} minus every bird
     * already sold and handed over.
     *
     * <h2>Why this is a separate method and not a fix to tryResolve</h2>
     *
     * <p>{@code totalRemainingChickenCount} on a daily log does NOT account for
     * sales and structurally cannot. The farmer never types it -- the
     * ကျန်ရှိကြက် field on the daily-log form is {@code readonly} and
     * auto-filled as {@code previous remaining - today's mortality} -- so the
     * only thing that can ever reduce it is a death. A farmer who sells 2,000
     * of 3,000 birds at the farm gate on day 41 still has a log reading 3,000
     * the next morning.
     *
     * <p>That is fine, and it is the log's job: it is the flock's MORTALITY
     * record, and every mortality figure in the app is derived from it. What it
     * is not is a count of birds present, and using it as one is how a dose
     * sized for 3,000 birds ends up going into water for 1,000 -- a threefold
     * overdose, on a day the flock is nearly ready for market.
     *
     * <p>So the two counts are kept apart:
     * <ul>
     *   <li>{@link #tryResolve} -- birds ALIVE per the farmer's record.
     *       Mortality-adjusted only. Anything measuring or deriving mortality
     *       must use this, including BatchProfitServiceImpl, which computes
     *       {@code mortality = purchased - live} and then {@code remaining =
     *       live - sold}. Subtracting sales inside tryResolve would report sold
     *       birds as dead there AND subtract them a second time.</li>
     *   <li>this method -- birds PRESENT. Alive minus delivered. Anything that
     *       physically acts on the flock -- dosage, water volume -- uses this.</li>
     * </ul>
     *
     * <p>Sold means handed over: accepted online orders, offer orders already
     * checked out, and farm-gate sales. The same three buckets
     * BatchAvailabilityService.deliverableCount() calls a sale, and
     * deliberately not live sell posts or open offers -- a listed bird is still
     * in the shed and still needs its medicine.
     *
     * <p>The returned {@code sourceDate} and {@code logMissingToday} are
     * carried through from the underlying log unchanged, so callers can still
     * label a figure as based on older data.
     */
    public Optional<LiveStock> tryResolvePresent(Batch batch) {
        return tryResolve(batch).map(alive -> {
            int delivered = deliveredCount(batch.getId());
            // Clamped at zero. A negative would mean more birds were sold than
            // the log says are alive, which happens legitimately for a day or
            // two: the farmer logs the post-collection drop before the sale row
            // is recorded, so both subtractions land at once. Under-reporting is
            // the safe direction for a number a dose is scaled by.
            int present = Math.max(0, alive.count() - delivered);
            return new LiveStock(present, alive.sourceDate(), alive.logMissingToday());
        });
    }

    /**
     * Same as {@link #tryResolvePresent} but throws rather than returning empty.
     *
     * <p>For the medicine dosage calculation above all: guessing a flock size
     * there produces a confidently wrong dose, so it fails loudly instead.
     */
    public LiveStock resolvePresent(Batch batch) {
        return tryResolvePresent(batch).orElseThrow(() -> new ResourceNotFoundException(
                "Batch " + batch.getId() + " has no daily log AND no initial chicken count recorded yet; "
                        + "cannot determine how many birds are present."));
    }

    /** Birds already handed over to a buyer, by any route. */
    private int deliveredCount(Long batchId) {
        return marketplaceOrderRepository.sumAcceptedQuantityByBatchId(batchId)
                + marketplaceOrderRepository.sumOpenOfferOrderQuantityByBatchId(batchId)
                + offlineSaleRepository.sumQuantityByBatchId(batchId);
    }
}
