package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Notices that the calendar day has changed under a RUNNING process, and does
 * for the new day what a restart would have done.
 *
 * <h2>Why the cron jobs are not enough</h2>
 *
 * <p>Spring schedules each {@code @Scheduled(cron = ...)} firing as a
 * <em>relative delay</em> on a monotonic timer, computed once from the wall
 * clock at scheduling time. Move the system date forward and that countdown
 * is untouched -- it still has its original real-world delay left to run, so
 * a midnight cron does not fire for the new date, nor for any of the days
 * skipped over. Every daily job silently stops until the process is
 * restarted. Nothing logs, because from the scheduler's point of view nothing
 * happened.
 *
 * <p>This watchdog uses {@code fixedDelay}, which is monotonic too and
 * therefore keeps ticking across the jump. It compares the wall-clock DATE it
 * last saw against the current one, and on a change runs the same step
 * StartupCatchUpRunner runs: completing batches whose cycle has ended.
 */
@Component
@RequiredArgsConstructor
public class DailyRolloverWatchdog {

    private static final Logger log = LoggerFactory.getLogger(DailyRolloverWatchdog.class);

    private final PremiumExpiryCronJob premiumExpiryCronJob;
    private final MedicationTaskService medicationTaskService;

    @Value("${app.daily-rollover.enabled:true}")
    private boolean enabled;

    // Deliberately not persisted. The point of this is to detect change within
    // one process lifetime; a restart runs StartupCatchUpRunner, which covers
    // the same ground more thoroughly.
    private LocalDate lastSeenDate;

    /**
     * Ticks every {@code app.daily-rollover.check-interval-ms} of REAL time,
     * whatever the wall clock says. Cheap: one field comparison on the
     * overwhelming majority of ticks, and it only touches the database on an
     * actual date change -- which is what makes a short interval affordable
     * when testing by moving the system clock, where a 60s wait per attempt
     * is the slowest part of the loop.
     */
    @Scheduled(
            fixedDelayString = "${app.daily-rollover.check-interval-ms:60000}",
            initialDelayString = "${app.daily-rollover.check-interval-ms:60000}")
    public void checkForDateChange() {
        if (!enabled) {
            return;
        }

        LocalDate today = LocalDate.now();

        // No first-tick special case: lastSeenDate starts as plain "unset"
        // (never equal to any real date), so the very first tick falls
        // through to the same date-change check every other tick uses --
        // self-correcting regardless of whether the clock moved before this
        // tick ever ran. Idempotent by construction, so on the ordinary case
        // -- no jump, StartupCatchUpRunner's date is still current -- this
        // only costs one harmless redundant pass.
        if (!today.equals(lastSeenDate)) {
            if (lastSeenDate == null) {
                log.info("First rollover check of this process; running the daily jobs for {}.", today);
            } else {
                log.info("Calendar date moved from {} to {} while running; replaying the daily jobs for {}.",
                        lastSeenDate, today, today);
            }
            runStep("completing batches whose cycle has ended",
                    premiumExpiryCronJob::sweepCyclesMissedWhileDown);
            // The calendar date moved under a running process, exactly the
            // scenario that also silently stalls the 07:00/00:00 medication
            // cron triggers (see this class's own javadoc) -- replay them too.
            runStep("generating today's medication tasks for already-active batches",
                    medicationTaskService::generateAndNotifyMorningTasks);
            runStep("sweeping overdue medication tasks",
                    medicationTaskService::sweepOverdueTasks);
            lastSeenDate = today;
        }
    }

    /**
     * A throw here would be swallowed by the scheduler and -- worse -- would
     * stop this fixedDelay task from ever being rescheduled, silently disabling
     * the watchdog for the rest of the process's life.
     */
    private void runStep(String description, Runnable step) {
        log.info("Daily rollover: {}.", description);
        try {
            step.run();
        } catch (RuntimeException ex) {
            log.error("Daily rollover step '{}' failed; continuing. Cause: {}", description, ex.getMessage(), ex);
        }
    }
}
