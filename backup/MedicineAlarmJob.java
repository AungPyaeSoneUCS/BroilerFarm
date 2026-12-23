package com.poultry.broiler_farming_system.scheduling;

import com.poultry.broiler_farming_system.entity.BatchAlarm;
import com.poultry.broiler_farming_system.repository.BatchAlarmRepository;
import org.quartz.Job;
import org.quartz.JobExecutionContext;
import org.quartz.JobExecutionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;

/**
 * Fires on a BatchAlarm's own cronExpression. Quartz instantiates this class
 * itself via reflection (no-arg constructor) rather than obtaining it from
 * the Spring container, so it is never AOP-proxied -- @Transactional here
 * would be silently ignored. Field injection (via AutowiringSpringBeanJobFactory,
 * see config.QuartzConfig) is used instead of constructor injection for the
 * same reason. The call below into BatchAlarmRepository still gets its own
 * proper transaction from that bean's own proxy.
 *
 * NOTE: this job intentionally does NOT estimate a dose or notify the farmer
 * anymore. That responsibility now belongs entirely to the fixed 07:00/17:00/
 * 00:00 MedicationTaskService sweep (MorningMedicationAlertCronJob etc.),
 * which decides "is this medicine due today" from the admin's per-medicine
 * start_day/end_day window -- NOT from this alarm's cron. Firing
 * a second, cron-timed notification/estimate here (as this job used to do)
 * duplicated every alert the farmer already got from the 07:00 sweep. This
 * job is kept only to advance/display `scheduledTime` for the alarms UI;
 * it has no farmer-facing side effect.
 */
public class MedicineAlarmJob implements Job {

    private static final Logger log = LoggerFactory.getLogger(MedicineAlarmJob.class);

    public static final String DATA_KEY_BATCH_ALARM_ID = "batchAlarmId";

    @Autowired
    private BatchAlarmRepository batchAlarmRepository;

    @Override
    public void execute(JobExecutionContext context) throws JobExecutionException {
        Long batchAlarmId = context.getJobDetail().getJobDataMap().getLong(DATA_KEY_BATCH_ALARM_ID);

        BatchAlarm alarm = batchAlarmRepository.findById(batchAlarmId).orElse(null);
        if (alarm == null) {
            log.warn("Medicine alarm {} no longer exists; skipping this firing.", batchAlarmId);
            return;
        }
        if (Boolean.TRUE.equals(alarm.getIsCompleted())) {
            log.info("Medicine alarm {} is already marked done; skipping this firing.", batchAlarmId);
            return;
        }

        Date nextFireTime = context.getNextFireTime();
        if (nextFireTime != null) {
            alarm.setScheduledTime(LocalDateTime.ofInstant(nextFireTime.toInstant(), ZoneId.systemDefault()));
            batchAlarmRepository.save(alarm);
        }
    }
}
