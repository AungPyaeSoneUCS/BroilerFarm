package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Runs every day at exactly 07:00 Myanmar time. Same fixed-cron pattern as
 * DailyLogEnforcementCronJob (see SchedulingConfig) -- this is a
 * system-wide static schedule, not a per-batch dynamic one, so it belongs
 * on Spring's @Scheduled rather than Quartz.
 *
 * The zone comes from app.timezone, which is empty by default so Spring
 * falls back to TimeZone.getDefault() -- the clock of the machine running
 * the app. That is deliberate and load-bearing: generateAndNotifyMorningTasks()
 * below decides what is due with a bare LocalDate.now(), also the JVM default
 * zone. This used to be pinned to "Asia/Yangon" while that call was not, so on
 * a machine set to anything else (UTC containers, a laptop in another zone)
 * 07:00 Yangon arrived while LocalDate.now() still read yesterday -- tasks were
 * stamped with the wrong date and the farmer's page, a pure read on
 * LocalDate.now(), stayed empty. Both sides now read the same clock.
 *
 * A 07:00 firing missed while the process was down is replayed on the next
 * boot by StartupCatchUpRunner -- without it the farmer's task page, which
 * is a pure read, stays empty for the rest of the day.
 */
@Component
@RequiredArgsConstructor
public class MorningMedicationAlertCronJob {

    private final MedicationTaskService medicationTaskService;

    @Scheduled(cron = "0 0 7 * * *", zone = "${app.timezone:}")
    public void runMorningAlert() {
        medicationTaskService.generateAndNotifyMorningTasks();
    }
}
