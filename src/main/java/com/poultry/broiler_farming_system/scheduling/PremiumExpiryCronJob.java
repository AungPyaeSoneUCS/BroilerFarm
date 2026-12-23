// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/scheduling/PremiumExpiryCronJob.java
//
// CHANGES:
//   P0  evictBatchesPastCycleEnd now RETIRES THE BATCH'S LISTINGS before
//       completing it. Day-50 completion previously left APPROVED sell posts
//       with stock sitting on the public feed forever, and buyers kept ordering
//       against a run that was already over.
//   P1  Every sweep loop now has per-item try/catch and per-item transactions.
//       runDailyExpiryScan had neither, so a single InvalidBatchStateException
//       aborted the whole nightly job and every batch after it in the list
//       stayed ACTIVE -- silently, every night.
//   P1  warnBatchesNearingCycleEnd now reads a FRESH ACTIVE list. It used the
//       list captured before the sweeps ran, so batches completed seconds
//       earlier still got a "your cycle ends in 3 days" notification.
//   P2  All dates now come from the injected Clock, matching
//       BatchAvailabilityService, so the sell window and the cycle-end sweep
//       cannot disagree about what day it is.
// ============================================================================
package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.batch.BatchCompletionService;
import com.poultry.broiler_farming_system.service.batch.BatchService;
import com.poultry.broiler_farming_system.service.marketplace.BatchAvailabilityService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

/**
 * Daily Expiry &amp; Warning Job: runs at midnight every day.
 *  - Completes batches that have run out of birds (the PRIMARY completion
 *    trigger). This sweep is only the safety net: BatchCompletionService is
 *    called inline on both sale paths, so a batch sold out at 10:00 is
 *    completed at 10:00, not at midnight. What the sweep genuinely catches is
 *    a flock emptied by MORTALITY -- no sale fires there, so no inline hook
 *    runs -- plus anything missed while the app was down.
 *  - Evicts batches that have reached the final day of their farming cycle
 *    (start_date + cycle_duration_days - 1, since start_date is day 1), by
 *    auto-completing them through the same BatchService path "Stop Batch"
 *    uses (cancels pending Quartz alarms, locks tracking). This is now a
 *    BACKSTOP behind sold-out, and can be switched off with
 *    app.batch.complete-on-cycle-end=false -- read the field's javadoc before
 *    doing that, it holds up more than it looks like it does.
 *  - Warns farmers 3 days ahead of a batch cycle ending.
 *  - Warns users 3 days ahead of their posting_extension_expiry.
 *
 * <h2>Failure isolation</h2>
 *
 * <p>Every loop here processes ONE batch per transaction, inside a try/catch
 * that logs and continues. This is not defensive decoration. The job had
 * neither, and {@code stopBatch} throws {@code InvalidBatchStateException} for
 * several ordinary states (already stopped, never started), so a single such
 * row aborted the entire nightly run: every batch after it stayed ACTIVE, its
 * farmer was never demoted PAID -> FREE, its farm could never start the next
 * run, and nothing surfaced the failure. One farmer's bad row must not become
 * every farmer's bad night.
 *
 * <p>A real Spring bean, driven by {@code @Scheduled}, so plain constructor
 * injection works here.
 */
@Component
@RequiredArgsConstructor
public class PremiumExpiryCronJob {

    private static final Logger log = LoggerFactory.getLogger(PremiumExpiryCronJob.class);
    private static final int WARNING_DAYS_AHEAD = 3;

    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final BatchService batchService;
    private final BatchCompletionService batchCompletionService;
    private final BatchAvailabilityService batchAvailabilityService;
    private final NotificationService notificationService;
    // "Today" comes from here, not from a bare LocalDate.now(), so this sweep
    // and BatchAvailabilityService's day-40 gate always agree on the date. They
    // did not before: this job read the system clock while the sell gate read
    // the injected one, so under app.time.override the window that this sweep
    // is supposed to close was measured against a different day.
    private final Clock clock;

    /**
     * This bean, through its Spring proxy.
     *
     * <p>{@code @Transactional} is implemented by that proxy, so a plain
     * {@code this.completeAtCycleEnd(batch)} from the loop below would bypass
     * it and the REQUIRES_NEW would silently not happen -- leaving the loop
     * running in whatever transactional context it inherited, which is exactly
     * the all-or-nothing behaviour the isolation exists to remove. The failure
     * mode is invisible: the code looks annotated and behaves as if it is not.
     *
     * <p>{@code @Lazy} breaks the circular construction this would otherwise
     * cause. Field-injected rather than constructor-injected for the same
     * reason -- a constructor cannot receive a proxy of the bean it is building.
     */
    @Autowired
    @Lazy
    private PremiumExpiryCronJob self;

    /**
     * Whether reaching day 50 still completes a batch on its own.
     *
     * <p>Sold-out is now the PRIMARY completion trigger and it fires inline on
     * the sale, so this sweep is a backstop, not the main event. It is left ON
     * by default and you should think hard before turning it off, because it is
     * the only thing that ever ends a batch the farmer stops recording sales
     * for. Without it such a batch stays ACTIVE forever, which means: the
     * farmer is never demoted PAID -> FREE and keeps premium access for free,
     * the farm can never start its next run (FarmService requires the previous
     * batch to be finished), and the sellable window documented on
     * BatchAvailabilityService.minSellAgeDays -- [40, 50], closed by this very
     * sweep -- never closes.
     *
     * <p>Set {@code app.batch.complete-on-cycle-end=false} in
     * application.properties if you genuinely want sold-out to be the only way
     * a batch can end.
     */
    @Value("${app.batch.complete-on-cycle-end:true}")
    private boolean completeOnCycleEnd;

    /**
     * A batch's day count is a calendar day on the machine the app runs on --
     * app.timezone is empty by default so both the firing instant and the Clock
     * below read that same zone.
     *
     * <p>SET {@code app.timezone=Asia/Yangon} IN PRODUCTION. With it empty, a
     * UTC-hosted server rolls the day over at 06:30 Myanmar time, so a farmer
     * logging at 05:00 has it recorded against the previous day and every day
     * count derived from it -- including this one -- shifts by one.
     */
    @Scheduled(cron = "0 0 0 * * *", zone = "${app.timezone:}")
    public void runDailyExpiryScan() {
        LocalDate today = LocalDate.now(clock);

        // Sold-out first, and deliberately so. A batch that is BOTH sold out
        // and past day 50 should be recorded as having finished because it
        // emptied -- that is the true reason, and it is the one the farmer's
        // notification should state. Completing it flips it out of ACTIVE, so
        // the day-50 sweep below skips it on its own; stopBatch would throw on
        // the second attempt otherwise.
        //
        // Already fully isolated internally: see BatchCompletionService.
        batchCompletionService.sweepSoldOutBatches();

        if (completeOnCycleEnd) {
            // Re-queried, not reused. The sold-out sweep just flipped an
            // unknown number of these out of ACTIVE.
            evictBatchesPastCycleEnd(
                    batchRepository.findByStatusAndIsStartedTrue(BatchStatus.ACTIVE), today);
        }

        // Re-queried again, for the same reason. This used to run against the
        // list captured at the very top of the method, so a batch completed by
        // either sweep above still received a "your cycle ends in 3 days"
        // notification about a cycle that had already ended.
        warnBatchesNearingCycleEnd(
                batchRepository.findByStatusAndIsStartedTrue(BatchStatus.ACTIVE), today);
        warnPostingExtensionsNearingExpiry(today);
    }

    /**
     * Catches up on cycles that ended while the app was down. Invoked by
     * StartupCatchUpRunner, not by an @EventListener of its own -- see that
     * class for why the startup replay is centralised and switchable.
     *
     * <p>Deliberately only the eviction sweep, not the warnings: completing a
     * batch removes it from the ACTIVE query, so re-running this is a no-op,
     * whereas the "ending soon" notifications have no such guard and would
     * send a duplicate on every restart.
     */
    public void sweepCyclesMissedWhileDown() {
        LocalDate today = LocalDate.now(clock);
        log.info("Startup catch-up: sweeping sold-out batches, and batches whose cycle "
                + "ended on or before {}.", today);
        // Sold-out batches first, same reasoning as the midnight run. This is
        // also what catches a batch emptied by MORTALITY while the app was
        // down: no sale fired, so no inline hook ran.
        batchCompletionService.sweepSoldOutBatches();
        if (completeOnCycleEnd) {
            evictBatchesPastCycleEnd(
                    batchRepository.findByStatusAndIsStartedTrue(BatchStatus.ACTIVE), today);
        }
    }

    /**
     * Completes every batch that has reached the last day of its cycle.
     *
     * <p>Each batch is completed in its own transaction and its own try/catch;
     * see the class javadoc for why one failure must not abort the loop.
     */
    private void evictBatchesPastCycleEnd(List<Batch> batches, LocalDate today) {
        int completed = 0;
        int failed = 0;

        for (Batch batch : batches) {
            LocalDate lastDay = lastDayOfCycle(batch);
            // On the final day, not after it: the moment the farmer's card
            // reads "50 / 50 ရက်မြောက် · ကျန် 0 ရက်" the cycle is done, and a
            // batch still offering a "ရပ်ဆိုင်းမည်" button with zero days left
            // contradicts what the same card is showing.
            if (lastDay == null || today.isBefore(lastDay)) {
                continue;
            }
            try {
                // Through the proxy, or REQUIRES_NEW does not apply. See `self`.
                self.completeAtCycleEnd(batch);
                completed++;
            } catch (RuntimeException ex) {
                failed++;
                log.error("Cycle-end completion failed for batch {} (farmer {}, last day {}); "
                                + "skipping it and continuing the sweep.",
                        batch.getId(),
                        batch.getFarmer() != null ? batch.getFarmer().getId() : null,
                        lastDay, ex);
            }
        }

        if (completed > 0 || failed > 0) {
            log.info("Cycle-end sweep: {} batch(es) completed, {} skipped after errors, {} examined.",
                    completed, failed, batches.size());
        }
    }

    /**
     * Retires the batch's marketplace listings, completes it, and notifies the
     * farmer -- all in ONE transaction of its own.
     *
     * <h2>Why the listings have to come down here</h2>
     *
     * <p>This is the fix for the hole that kept the [40, 50] selling window
     * open indefinitely. A sell post's quantity only ever moves when an order
     * is ACCEPTED against that specific post, so completing the batch at day 50
     * left every APPROVED post on it sitting in the public feed with its
     * original stock intact. {@code listPosts()} filtered on post status and
     * quantity, never on the batch, so those posts stayed visible; buyers
     * ordered from them; sellers accepted. Birds "sold" at day 90 out of a run
     * that ended at day 50.
     *
     * <p>{@code closeListingsIfSoldOut} cannot be used for this. It is guarded
     * on the batch being SOLD OUT, and a day-50 batch usually is not -- it
     * still has birds, they are simply past the window. Calling it here would
     * be a silent no-op, which is precisely the state that produced the bug.
     * {@code retireListings} is the unconditional form written for this case.
     *
     * <p>Order matters: listings first, THEN completion. The reverse briefly
     * leaves a COMPLETED batch with live posts on the feed, and if the
     * transaction then failed it would leave that state permanently.
     *
     * <p>REQUIRES_NEW so each batch commits or rolls back on its own, and one
     * failure cannot undo the batches already completed by this sweep. It must
     * be invoked through the {@code self} proxy, never as a bare
     * {@code this.completeAtCycleEnd(...)} -- see that field.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void completeAtCycleEnd(Batch batch) {
        log.info("Batch {} reached the end of its {}-day cycle (started {}); auto-completing.",
                batch.getId(), batch.getCycleDurationDays(), batch.getStartDate());

        // 1. Take every live sell post and open offer off the marketplace.
        //    Unconditional -- the run is over whether or not birds remain.
        int retired = batchAvailabilityService.retireListings(batch, "cycle ended");
        if (retired > 0) {
            log.info("Batch {} cycle-end: retired {} live listing(s) that would otherwise have "
                    + "stayed on the public feed after completion.", batch.getId(), retired);
        }

        // 2. stopBatch() is ownership-checked; passing the batch's own farmer
        //    as the caller satisfies that trivially (a farmer always owns their
        //    own batch) while still going through the single choke point that
        //    also handles Quartz alarm eviction and PAID->FREE demotion.
        batchService.stopBatch(batch.getFarmer().getId(), batch.getId(), BatchStatus.COMPLETED);

        // 3. Only fired here (auto-completion), not from a farmer's own manual
        //    "Stop Batch" -- they already know they just clicked it.
        notificationService.notifyBatchAutoCompleted(batch);
    }

    private void warnBatchesNearingCycleEnd(List<Batch> batches, LocalDate today) {
        LocalDate warningTargetDate = today.plusDays(WARNING_DAYS_AHEAD);
        for (Batch batch : batches) {
            LocalDate lastDay = lastDayOfCycle(batch);
            // The farmer is told the batch's real final day, so the date in
            // the notification is the same one the card counts down to.
            if (lastDay != null && lastDay.equals(warningTargetDate)) {
                try {
                    notificationService.notifyBatchCycleEndingSoon(batch, lastDay, WARNING_DAYS_AHEAD);
                } catch (RuntimeException ex) {
                    // A notification that cannot be delivered is not a reason to
                    // stop notifying everyone else.
                    log.error("Could not send the cycle-ending-soon notice for batch {}; continuing.",
                            batch.getId(), ex);
                }
            }
        }
    }

    private void warnPostingExtensionsNearingExpiry(LocalDate today) {
        LocalDate warningTargetDate = today.plusDays(WARNING_DAYS_AHEAD);
        List<User> usersWithExtension = userRepository.findByPostingExtensionExpiryIsNotNull();
        for (User user : usersWithExtension) {
            try {
                LocalDate expiryDate = user.getPostingExtensionExpiry().toLocalDate();
                if (expiryDate.equals(warningTargetDate)) {
                    notificationService.notifyPostingExtensionExpiringSoon(user, expiryDate, WARNING_DAYS_AHEAD);
                }
            } catch (RuntimeException ex) {
                log.error("Could not send the posting-extension notice for user {}; continuing.",
                        user.getId(), ex);
            }
        }
        // No state to evict here: posting_extension_expiry is checked
        // directly against now() wherever posting privilege is enforced, so
        // its own passage is the eviction -- there's no separate flag to clear.
    }

    /**
     * The batch's final day, inclusive -- day N of a cycle is
     * start_date + (N-1), so the last day of a 50-day cycle is
     * start_date + 49, not start_date + 50.
     *
     * <p>Adding the raw duration instead lands on the day <em>after</em> the
     * cycle, which is what used to be shown to farmers as the completion date
     * and made the batch look like it stopped a day early.
     *
     * <p>A duration below 1 has no coherent final day, so it is treated the
     * same as an unset one rather than producing a last day before the start.
     */
    private LocalDate lastDayOfCycle(Batch batch) {
        if (batch.getStartDate() == null
                || batch.getCycleDurationDays() == null
                || batch.getCycleDurationDays() < 1) {
            return null;
        }
        return batch.getStartDate().plusDays(batch.getCycleDurationDays() - 1L);
    }
}
