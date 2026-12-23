package com.poultry.broiler_farming_system.service.batch;

import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.service.marketplace.BatchAvailabilityService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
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
 * medicine confirmations and mortality records on an empty shed -- including
 * the 18:00 SMS warning from DailyLogEnforcementCronJob, which costs real money
 * to send.
 *
 * <h2>Why flipping the status is the whole fix</h2>
 *
 * <p>Nothing downstream needed changing, and that is not a coincidence -- every
 * consumer was already written to respect ACTIVE:
 *
 * <ul>
 *   <li>{@code MedicationTaskServiceImpl.generateAndNotifyMorningTasks()} and
 *       {@code DailyLogEnforcementCronJob} both iterate
 *       {@code findByStatusAndIsStartedTrue(ACTIVE)};</li>
 *   <li>{@code MedicineScheduleServiceImpl} and {@code DailyLogServiceImpl}
 *       both gate on {@code isStarted && status == ACTIVE};</li>
 *   <li>{@code BatchService.stopBatch()} already evicts every pending Quartz
 *       alarm via {@code cancelAllForBatch()} before the status flips, so
 *       nothing can fire in the gap;</li>
 *   <li>the farmer's own pages (daily-log, medication-tasks, alarms) all filter
 *       to {@code status === 'ACTIVE'} client-side.</li>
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
 * not re-open it, and that is on purpose: {@code stopBatch} has already
 * unscheduled Quartz alarms and may have demoted the farmer PAID -> FREE, and
 * silently undoing those is a far larger and riskier operation than the
 * mistake it would be correcting. A farmer who completed a batch by recording a
 * sale they then deleted needs an admin, not an automatic rollback.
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
        // Quartz alarm eviction and the PAID -> FREE demotion check. Passing the
        // batch's own farmer as the caller satisfies the ownership guard
        // trivially -- the same trick PremiumExpiryCronJob uses for the day-50
        // sweep, and for the same reason: this is the system acting on the
        // farmer's behalf, not another user reaching into their batch.
        batchService.stopBatch(batch.getFarmer().getId(), batch.getId(), BatchStatus.COMPLETED);

        // A distinct message from the day-50 one. Telling a farmer who sold out
        // on day 43 that their batch "reached the end of its cycle" is simply
        // false, and it is the kind of false that makes people distrust the
        // rest of the numbers on the page.
        notificationService.notifyBatchSoldOutCompleted(batch);
        return true;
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
     * @return how many batches this sweep completed.
     */
    @Transactional
    public int sweepSoldOutBatches() {
        List<Batch> active = batchRepository.findByStatusAndIsStartedTrue(BatchStatus.ACTIVE);
        int completed = 0;
        for (Batch batch : active) {
            if (completeIfSoldOut(batch)) {
                completed++;
            }
        }
        if (completed > 0) {
            log.info("Sold-out sweep completed {} batch(es).", completed);
        }
        return completed;
    }

    /** Day number for the log line only; never used in a decision. */
    private String ageLabel(Batch batch) {
        Integer age = batchAvailabilityService.ageInDays(batch);
        return age == null ? "?" : String.valueOf(age);
    }
}
