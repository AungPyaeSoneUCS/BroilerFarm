package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Runs every day at exactly 00:00 on the app machine's own clock (app.timezone,
 *  empty by default) -- the start of the *next* day. Same reasoning as
 *  MorningMedicationAlertCronJob: sweepOverdueTasks() compares against
 *  LocalDate.now(), so the firing has to happen on that same clock or it
 *  sweeps the wrong day's tasks.
 *
 *  A midnight firing missed while the process was down is replayed on the
 *  next boot by StartupCatchUpRunner. */
@Component
@RequiredArgsConstructor
public class MedicationOverdueSweepCronJob {

    private final MedicationTaskService medicationTaskService;

    @Scheduled(cron = "0 0 0 * * *", zone = "${app.timezone:}")
    public void runOverdueSweep() {
        medicationTaskService.sweepOverdueTasks();
    }
}
