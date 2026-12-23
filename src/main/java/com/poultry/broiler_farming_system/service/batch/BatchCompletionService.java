// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/batch/BatchCompletionService.java
//
// CHANGES (P1 -- scheduler robustness):
//   sweepSoldOutBatches() is no longer a single @Transactional over the whole
//   loop. It was, so a throw on batch #40 rolled back the 39 completions that
//   had already succeeded.
//
//   Each batch is now completed in its OWN transaction
//   (completeIfSoldOutIsolated, REQUIRES_NEW) inside a try/catch, so one bad
//   row is logged and skipped instead of taking out the sweep.
//
//   completeIfSoldOut() keeps the DEFAULT propagation and must -- read the
//   javadoc on completeIfSoldOutIsolated before changing that; making the
//   inline path REQUIRES_NEW would silently break sold-out detection on the
//   two sale routes.
// ============================================================================
package com.poultry.broiler_farming_system.service.batch;

import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.service.marketplace.BatchAvailabilityService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Ends a batch's run the moment its last bird is gone.
 *
 * <h2>Why this exists</h2>
 *
 * <p>Completion used to have exactly one trigger: day 50, swept at midnight by
 * {@link com.poultry.broiler_farming_system.scheduling.PremiumExpiryCronJob}.
 * A farmer who sold their whole flock on day 43 stayed ACTIVE for another week,
 * and because every reminder in the app keys off
 * {@code findByStatusAndIsStartedTrue(ACTIVE)}, they kept being asked for
 * mortality records on an empty shed -- including the 18:00 SMS warning from
 * DailyLogEnforcementCronJob, which costs real money to send.
 *
 * <h2>Why flipping the status is the whole fix</h2>
 *
 * <p>Nothing downstream needed changing, and that is not a coincidence -- every
 * consumer was already written to respect ACTIVE:
 *
 * <ul>
 *   <li>{@code DailyLogEnforcementCronJob} iterates
 *       {@code findByStatusAndIsStartedTrue(ACTIVE)};</li>
 *   <li>{@code DailyLogServiceImpl} gates on
 *       {@code isStarted && status == ACTIVE};</li>
 *   <li>the farmer's own pages all filter to {@code status === 'ACTIVE'}
 *       client-side.</li>
 * </ul>
 *
 * <p>So the sold-out requirement reduces to calling {@code stopBatch} at the
 * right instant. This class is that instant, kept in one place because the
 * batch can empty through three different doors -- an accepted online order, a
 * farm-gate sale, or mortality taking the last bird -- and a rule enforced at
 * two of three doors is not a rule.
 *
 * <h2>Deliberately NOT self-reversing</h2>
 *
 * <p>Completion is one-way. Deleting an offline sale on a completed batch will
 * not re-open it, and that is on purpose: {@code stopBatch} may have already
 * demoted the farmer PAID -> FREE, and silently undoing that is a far larger
 * and riskier operation than the mistake it would be correcting. A farmer who
 * completed a batch by recording a sale they then deleted needs an admin, not
 * an automatic rollback.
 */
@Service
@RequiredArgsConstructor
public class BatchCompletionService {

    private static final Logger log = LoggerFactory.getLogger(BatchCompletionService.class);

    private final BatchRepository batchRepository;
    private final BatchService batchService;
    private final BatchAvailabilityService batchAvailabilityService;
    private final NotificationService notificationService;

    /**
     * This bean, through its Spring proxy.
     *
     * <p>Needed because {@code @Transactional} is implemented by that proxy: a
     * plain {@code this.completeIfSoldOutIsolated(batch)} call from
     * {@link #sweepSoldOutBatches()} would bypass it entirely and the
     * REQUIRES_NEW would silently not happen -- the exact failure the isolation
     * is there to prevent, and an invisible one. {@code @Lazy} breaks the
     * circular construction this would otherwise cause.
     *
     * <p>Field-injected rather than constructor-injected for the same reason;
     * a constructor cannot receive a proxy of the bean it is constructing.
     */
    @Autowired
    @Lazy
    private BatchCompletionService self;

    /**
     * Completes {@code batch} if, and only if, it has just run out of birds.
     * Safe to call after any operation that could have emptied it -- it is a
     * no-op on a batch that still has stock, and a no-op on one that is already
     * COMPLETED or CANCELLED.
     *
     * <p>Call this AFTER the sale itself has been saved and after
     * {@link BatchAvailabilityService#closeListingsIfSoldOut(Batch)}: the
     * sold-out test reads the sale back out of the repositories, so a sale that
     * has not been flushed yet will not be counted, and retiring the listings
     * first means the batch is not left completed with live posts still on the
     * marketplace.
     *
     * <p><b>Propagation is deliberately the default (REQUIRED).</b> The two
     * inline callers -- MarketplaceOrderServiceImpl.accept and
     * BatchProfitServiceImpl.addOfflineSale -- invoke this from inside the
     * transaction that just wrote the sale. That sale is not committed yet, so
     * it is visible ONLY to that transaction; joining it is what lets the
     * sold-out test see the very sale that emptied the batch. Switching this to
     * REQUIRES_NEW would give it a fresh connection that cannot see the
     * uncommitted row, the batch would read as still having stock, and
     * completion would silently never fire on either sale path. Use
     * {@link #completeIfSoldOutIsolated(Batch)} for the sweep instead.
     *
     * @return true if this call completed the batch.
     */
    public boolean completeIfSoldOut(Batch batch) {
        if (batch == null || !batchAvailabilityService.isSoldOutForCompletion(batch)) {
            return false;
        }

        log.info("Batch {} has no birds left to deliver; auto-completing on sold-out "
                + "(day {} of a {}-day cycle).",
                batch.getId(), ageLabel(batch), batch.getCycleDurationDays());

        // Routed through stopBatch rather than setting the status directly, so
        // sold-out completion picks up everything a manual "ရပ်ဆိုင်းမည်" does:
        // the PAID -> FREE demotion check. Passing the batch's own farmer as
        // the caller satisfies the ownership guard trivially -- the same
        // trick PremiumExpiryCronJob uses for the day-50 sweep, and for the
        // same reason: this is the system acting on the farmer's behalf, not
        // another user reaching into their batch.
        batchService.stopBatch(batch.getFarmer().getId(), batch.getId(), BatchStatus.COMPLETED);

        // A distinct message from the day-50 one. Telling a farmer who sold out
        // on day 43 that their batch "reached the end of its cycle" is simply
        // false, and it is the kind of false that makes people distrust the
        // rest of the numbers on the page.
        notificationService.notifyBatchSoldOutCompleted(batch);
        return true;
    }

    /**
     * {@link #completeIfSoldOut(Batch)} in a transaction of its own.
     *
     * <p>For BATCH SWEEPS ONLY -- never for the inline sale paths, which need
     * to see their own uncommitted sale (see that method's propagation note).
     * A sweep has no such requirement: every batch it looks at was committed
     * long ago, so a fresh transaction sees exactly the same data.
     *
     * <p>REQUIRES_NEW is what makes one bad row survivable. The sweep used to
     * be a single transaction spanning the whole loop, so an exception on batch
     * #40 -- an already-stopped batch, a null farmer, anything -- rolled back
     * the 39 completions that had already succeeded, and the log showed 39
     * cheerful "auto-completing" lines for work that no longer existed.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public boolean completeIfSoldOutIsolated(Batch batch) {
        return completeIfSoldOut(batch);
    }

    /**
     * Sweeps every ACTIVE started batch and completes the ones with no birds
     * left. Belt-and-braces behind the inline hooks on the two sale paths:
     * this is what catches a batch emptied by MORTALITY rather than by a sale
     * (no sale path fires, so nothing else would notice until day 50), plus
     * anything the inline hooks missed while the app was down.
     *
     * <p>Runs from the midnight job and from startup catch-up. Idempotent by
     * construction: a completed batch drops out of the ACTIVE query, so a
     * repeat run finds nothing to do and sends no duplicate notification.
     *
     * <p>Deliberately NOT {@code @Transactional} itself. The isolation lives on
     * the per-batch call, and wrapping the loop as well would defeat it -- an
     * outer transaction that ultimately rolls back cannot undo the committed
     * inner ones, so the two would report different truths.
     *
     * @return how many batches this sweep completed.
     */
    public int sweepSoldOutBatches() {
        List<Batch> active = batchRepository.findByStatusAndIsStartedTrue(BatchStatus.ACTIVE);
        int completed = 0;
        int failed = 0;

        for (Batch batch : active) {
            try {
                // Through the proxy, or REQUIRES_NEW does not apply. See `self`.
                if (self.completeIfSoldOutIsolated(batch)) {
                    completed++;
                }
            } catch (RuntimeException ex) {
                // Logged and skipped, never rethrown. A batch this sweep cannot
                // complete is a problem for that ONE farmer; aborting here would
                // silently leave every batch later in the list ACTIVE forever --
                // never demoted PAID -> FREE, never able to start its next run --
                // and the failure would recur every night with nobody noticing.
                failed++;
                log.error("Sold-out sweep failed for batch {} (farmer {}); skipping it and continuing.",
                        batch.getId(),
                        batch.getFarmer() != null ? batch.getFarmer().getId() : null,
                        ex);
            }
        }

        if (completed > 0 || failed > 0) {
            log.info("Sold-out sweep: {} batch(es) completed, {} skipped after errors, {} examined.",
                    completed, failed, active.size());
        }
        return completed;
    }

    /** Day number for the log line only; never used in a decision. */
    private String ageLabel(Batch batch) {
        Integer age = batchAvailabilityService.ageInDays(batch);
        return age == null ? "?" : String.valueOf(age);
    }
}
