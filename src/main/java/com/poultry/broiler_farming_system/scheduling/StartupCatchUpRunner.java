package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.service.estimation.BatchEstimationPriceService;
import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Replays the daily jobs that were missed while the app was down.
 *
 * <p>Spring's @Scheduled only fires if the process happens to be alive at the
 * scheduled instant and never replays a firing it missed. A server that was
 * off overnight -- or simply restarted mid-cycle -- would otherwise leave a
 * finished batch running, because the pages that show batch state are pure
 * reads that generate nothing themselves.
 *
 * <p>Every step here is idempotent, so restarting repeatedly does not
 * duplicate work: completing a batch takes it out of the ACTIVE set.
 *
 * <p>Set {@code app.startup-catch-up.enabled=false} to switch this off --
 * which is what the @SpringBootTest context test does, since booting a real
 * context must not reach into the live database and complete batches or notify
 * farmers as a side effect of running the test suite.
 */
@Component
@RequiredArgsConstructor
public class StartupCatchUpRunner {

    private static final Logger log = LoggerFactory.getLogger(StartupCatchUpRunner.class);

    private final PremiumExpiryCronJob premiumExpiryCronJob;
    private final BatchEstimationPriceService batchEstimationPriceService;
    private final MedicationTaskService medicationTaskService;

    @Value("${app.startup-catch-up.enabled:true}")
    private boolean enabled;

    @EventListener(ApplicationReadyEvent.class)
    public void runMissedJobs() {
        if (!enabled) {
            log.info("Startup catch-up is disabled (app.startup-catch-up.enabled=false); skipping.");
            return;
        }

        // Any batch that was already ACTIVE and started before per-batch
        // price auto-snapshotting shipped gets one frozen here, from whatever
        // the admin's config holds right now, so it stops drifting with every
        // future admin price edit. A no-op on every subsequent boot for a
        // batch already snapshotted -- see
        // BatchEstimationPriceServiceImpl.backfillPriceSnapshotsForActiveBatches().
        runStep("backfilling estimation-price snapshots for already-active batches",
                batchEstimationPriceService::backfillPriceSnapshotsForActiveBatches);

        runStep("completing batches whose cycle has ended",
                premiumExpiryCronJob::sweepCyclesMissedWhileDown);

        // A 07:00/00:00 firing missed while the app was down otherwise leaves
        // the farmer's task page empty (a pure read) and nothing ever flips
        // an overnight-missed task to OVERDUE. Both are idempotent per
        // (alarm, date) / per-task, so replaying them on every boot is safe.
        runStep("generating today's medication tasks for already-active batches",
                medicationTaskService::generateAndNotifyMorningTasks);
        runStep("sweeping overdue medication tasks",
                medicationTaskService::sweepOverdueTasks);
    }

    /**
     * A listener that throws on ApplicationReadyEvent aborts startup, so a
     * catch-up must never be able to take the application down with it. One
     * bad batch is a logged problem; an app that will not boot is an outage.
     * Each step is isolated so a failure in one still lets the others run.
     */
    private void runStep(String description, Runnable step) {
        log.info("Startup catch-up: {}.", description);
        try {
            step.run();
        } catch (RuntimeException ex) {
            log.error("Startup catch-up step '{}' failed; continuing. Cause: {}",
                    description, ex.getMessage(), ex);
        }
    }
}
