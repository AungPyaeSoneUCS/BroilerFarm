package com.poultry.broiler_farming_system.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.DateTimeException;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeParseException;

/**
 * The application's single source of "what time is it".
 *
 * <h2>Why</h2>
 *
 * <p>Testing milestone behaviour -- day 40 selling age, day 50 cycle end, the
 * day-by-day medicine dosage ranges -- means putting a batch at a chosen age.
 * The only lever for that used to be the machine's own clock, and moving that
 * is what produced the "day -46" and "day -1" errors: a batch created while the
 * OS clock said one date, viewed after it said an earlier one, has a start date
 * in the future, and {@code DAYS.between(startDate, now) + 1} goes negative.
 * Nothing downstream is wrong; there is simply no dosage range configured for
 * day -46, and there never will be.
 *
 * <p>An injected clock moves the simulated date INSIDE the app, where every
 * date is derived from one place and stays internally consistent, instead of
 * outside it where the database, the JVM, Quartz, and the browser all disagree.
 *
 * <h2>Use</h2>
 *
 * <p>Real time (the default -- leave the property out entirely in production):
 * <pre>
 * app.time.override=
 * </pre>
 *
 * <p>Simulated time, ISO-8601 local date-time, interpreted in {@code app.timezone}:
 * <pre>
 * app.time.override=2026-06-14T09:00:00
 * </pre>
 *
 * <p>Override with {@code -Dapp.time.override=...} on the command line, or with
 * a {@code application-simulate.properties} profile, so it never gets committed
 * on by accident.
 *
 * <h2>The one property that behaves differently</h2>
 *
 * <p>A FIXED clock does not tick. That is what you want for computing a batch
 * age (every read inside one request agrees), and what you do NOT want for a
 * long-running process that measures elapsed time. Nothing in this app does the
 * latter, but if you add one, inject {@code Clock.systemDefaultZone()}
 * explicitly rather than this bean.
 *
 * <p>Quartz and Spring's {@code @Scheduled} cron triggers fire on the REAL
 * system clock regardless -- they were built before this bean existed and do
 * not consult it. So a simulated date changes what the jobs compute, not when
 * they run. To exercise a cron path under a simulated date, call its method
 * directly (StartupCatchUpRunner already does exactly this on boot).
 */
@Configuration
public class ClockConfig {

    private static final Logger log = LoggerFactory.getLogger(ClockConfig.class);

    @Bean
    public Clock applicationClock(
            @Value("${app.time.override:}") String override,
            // Declared "${app.timezone:}" -- empty default -- to match every
            // @Scheduled cron in this app. A default of "Asia/Yangon" here was
            // the startup crash: a @Value default only applies when the property
            // is ABSENT, and app.timezone is present-but-blank in
            // application.properties. So the default never fired, "" reached
            // ZoneId.of(), and it threw "Invalid ID for ZoneOffset, invalid
            // format:" before any bean could be built.
            @Value("${app.timezone:}") String timezone) {

        ZoneId zone = resolveZone(timezone);

        if (override == null || override.isBlank()) {
            return Clock.system(zone);
        }

        LocalDateTime simulated;
        try {
            simulated = LocalDateTime.parse(override.trim());
        } catch (DateTimeParseException ex) {
            // Fail loud and fall back to real time. A malformed override that
            // silently became "now" would be far worse than an error log: every
            // milestone test would quietly pass against the wrong date.
            log.error("app.time.override='{}' is not a valid ISO-8601 local date-time "
                    + "(expected e.g. 2026-06-14T09:00:00). Falling back to REAL system time.",
                    override, ex);
            return Clock.system(zone);
        }

        log.warn("=".repeat(72));
        log.warn("DATE SIMULATION ACTIVE. The application believes it is {} ({}).", simulated, zone);
        log.warn("Batch ages, dosage ranges and daily-log dates are all computed from this.");
        log.warn("Unset app.time.override before running in production.");
        log.warn("=".repeat(72));

        return Clock.fixed(ZonedDateTime.of(simulated, zone).toInstant(), zone);
    }

    /**
     * Blank -> the machine's default zone, matching how every {@code @Scheduled}
     * cron in this app resolves {@code ${app.timezone:}}: Spring hands a blank
     * zone straight to {@code TimeZone.getDefault()}. Keeping the two in step
     * matters -- a clock on one zone and cron triggers on another would put the
     * daily rollover and the 18:00 reminder on different days near midnight.
     *
     * <p>A malformed value falls back rather than killing startup. This bean is
     * a dependency of half the service graph, so throwing here takes the whole
     * application down over a typo in a config file, and the stack trace names
     * whichever bean Spring happened to build first (an
     * adminMarketplaceController, say) rather than the property at fault.
     */
    private ZoneId resolveZone(String timezone) {
        if (timezone == null || timezone.isBlank()) {
            return ZoneId.systemDefault();
        }
        try {
            return ZoneId.of(timezone.trim());
        } catch (DateTimeException ex) {
            log.error("app.timezone='{}' is not a valid zone ID (expected e.g. Asia/Yangon). "
                    + "Falling back to the system default zone, {}.",
                    timezone, ZoneId.systemDefault(), ex);
            return ZoneId.systemDefault();
        }
    }
}