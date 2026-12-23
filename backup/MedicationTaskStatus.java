package com.poultry.broiler_farming_system.entity.enums;

/**
 * Per-day lifecycle state for a MedicationTaskLog. One row per (batch_alarm,
 * task_date) pair is created by the 7:00 AM cron job and walked through this
 * lifecycle by the evening form submission or the midnight sweep job.
 *
 *   DUE        -> created at 07:00, morning push sent
 *   COMPLETED  -> farmer submitted the 17:00 combined form before midnight
 *   OVERDUE    -> midnight sweep found it still DUE and force-closed it
 */
public enum MedicationTaskStatus {
    DUE,
    COMPLETED,
    OVERDUE
}
