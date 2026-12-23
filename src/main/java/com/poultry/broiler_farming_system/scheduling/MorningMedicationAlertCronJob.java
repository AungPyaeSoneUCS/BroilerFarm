package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Runs every day at 07:00 on the app machine's own clock (app.timezone, empty
 * by default -- see application.properties). generateAndNotifyMorningTasks()
 * below decides what is due with a bare LocalDate.now(), the same JVM default
 * zone, so both sides always agree on "today".
 *
 * A 07:00 firing missed while the process was down is replayed on the next
 * boot by StartupCatchUpRunner.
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
