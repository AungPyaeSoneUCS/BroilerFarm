package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.entity.License;
import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;
import com.poultry.broiler_farming_system.repository.LicenseRepository;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

/**
 * Daily check: warns a farmer that their licence's expiry_date is
 * approaching, at three fixed lead times -- 30, 7 and 3 days out.
 *
 * <p>Modelled directly on {@code PostingExtensionExpiryNotifier}: each
 * threshold is an EXACT-date match against {@code today + N}, so a given
 * licence is warned once per threshold as the daily cron ticks past it, with
 * no separate "already notified" flag to write or maintain. A licence still
 * gets all three warnings over its lifetime (30-day, then 7-day, then 3-day)
 * because each is a distinct target date.
 *
 * <p>{@code LicenseRepository.findExpiringBetween} already exists for exactly
 * this purpose (see its own javadoc: "For the expiry-warning notification")
 * but was never wired to anything -- this class is that wiring. Called with
 * {@code today == horizon == targetDate}, the BETWEEN becomes an exact-day
 * match.
 *
 * <p>Deliberately does NOT flip a licence's stored {@code status} from ACTIVE
 * to EXPIRED. That is a different, unrequested concern with its own audit
 * trail ({@code LicenseHistoryAction.EXPIRED}, {@code LicenseRepository.findLapsed})
 * and its own admin-facing consequences (LicenseGuard.effectiveStatus()
 * already computes the true status live from expiry_date regardless of what
 * this job does or doesn't touch, so nothing here is required for the app to
 * behave correctly -- only for a farmer to be warned in advance).
 *
 * <p>Deliberately NOT {@code @Transactional} here, matching
 * PostingExtensionExpiryNotifier: {@code notifyLicenseExpiringSoon} has its
 * own write transaction per notification, and wrapping this method in one
 * risks a nested write joining a read-only connection on some JDBC drivers.
 *
 * <p>REQUIRES {@code @EnableScheduling}, already turned on by
 * {@code SchedulingConfig}.
 */
@Component
@RequiredArgsConstructor
public class LicenseExpiryReminderCronJob {

    private static final Logger log = LoggerFactory.getLogger(LicenseExpiryReminderCronJob.class);

    /** Lead times, in days before expiry_date, that trigger a reminder. */
    private static final int[] WARNING_DAYS_AHEAD = { 30, 7, 3 };

    private final LicenseRepository licenseRepository;
    private final NotificationService notificationService;
    private final Clock clock;

    // Runs once daily at 08:00 server time -- the same slot as
    // PostingExtensionExpiryNotifier, so a farmer's morning notification bell
    // fills up once, not on a schedule scattered across several jobs.
    // Cron fields: second minute hour day-of-month month day-of-week.
    @Scheduled(cron = "0 0 8 * * *", zone = "${app.timezone:}")
    public void notifyExpiringSoon() {
        LocalDate today = LocalDate.now(clock);
        for (int daysAhead : WARNING_DAYS_AHEAD) {
            warnAt(today, daysAhead);
        }
    }

    private void warnAt(LocalDate today, int daysAhead) {
        LocalDate targetDate = today.plusDays(daysAhead);
        List<License> expiring = licenseRepository.findExpiringBetween(
                LicenseStatus.ACTIVE, targetDate, targetDate);

        if (expiring.isEmpty()) {
            return;
        }
        log.info("License expiry check ({} day(s) ahead): {} license(s) expiring on {}",
                daysAhead, expiring.size(), targetDate);

        for (License license : expiring) {
            try {
                notificationService.notifyLicenseExpiringSoon(license, daysAhead);
            } catch (RuntimeException ex) {
                // One undeliverable notification must not stop the rest of the
                // sweep -- same reasoning as PremiumExpiryCronJob's per-item
                // try/catch around its own warning loops.
                log.error("Could not send the {}-day expiry reminder for license {}; continuing.",
                        daysAhead, license.getId(), ex);
            }
        }
    }
}
