-- Manual cleanup migration (run once against an existing database).
--
-- Removes the Medicine Schedule/alarm feature: daily medicine dosage
-- reminders, the farmer "mark as given" task flow, the dosage calculator,
-- admin medication compliance reporting, and the Quartz job store that
-- scheduled the per-batch alarms. Hibernate ddl-auto=update never DROPs
-- tables/columns, so this has to be done by hand.
--
-- Does NOT touch the medicine COST ESTIMATION feature (EstimationBaseConfig,
-- EstimationMedicineConfig, EstimationBatchFeedPrice/MedicinePrice) -- that is
-- a separate system (farmer's "ကုန်ကျစရိတ်ခန့်မှန်းရန်" tab) and stays.
--
-- Matches the existing manual-SQL convention in this db/migration/ folder
-- (these scripts are not auto-applied by Flyway/Liquibase).
--
-- ---------------------------------------------------------------------------
-- ORDER MATTERS
-- ---------------------------------------------------------------------------
-- 1. Delete the notifications rows FIRST -- NotificationType.MEDICINE_ALARM_DUE
--    is being removed from the Java enum in the same change, and a row still
--    holding that value fails to deserialize on read (breaking a farmer's
--    ENTIRE notification list, not just that row) the moment the app deploys
--    with the enum change. Run this script before deploying, not after.
-- 2. Drop the FK columns on batch_expenses before dropping the tables they
--    reference, so the foreign key constraints don't block the table drops.
-- ---------------------------------------------------------------------------

-- 1. Notifications referencing the removed NotificationType.
DELETE FROM notifications WHERE type = 'MEDICINE_ALARM_DUE';

-- 2. Dosage-schedule data stored in the shared system_configurations table
--    (medicine.<NORM>.R<n>.* range keys, and legacy pre-range flat keys).
--    Scoped to the 'medicine.' prefix only -- this table holds many unrelated
--    keys too (e.g. COST_VARIANCE_WARNING_THRESHOLD_PERCENT), so the table
--    itself is not touched.
DELETE FROM system_configurations WHERE config_key LIKE 'medicine.%';

-- 3. FK columns on batch_expenses (the general/actual-cost expense ledger,
--    which stays). Historical rows linked via batch_alarm_id lose that
--    linkage; the underlying expense row (amount/description/date) is
--    unaffected and now reads as an ordinary general expense.
--
--    Constraint names are Hibernate's auto-generated hashes, not fixed names
--    -- verify with the query below before running on a database other than
--    the one this script was written against, and substitute if different:
--      SELECT CONSTRAINT_NAME, COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE
--       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'batch_expenses'
--         AND REFERENCED_TABLE_NAME IN ('batch_alarms', 'medication_task_logs');
ALTER TABLE batch_expenses DROP FOREIGN KEY FKpmtummpuj6u4q62exd0xksw0b; -- batch_alarm_id -> batch_alarms
ALTER TABLE batch_expenses DROP FOREIGN KEY FKgmf8nlg4gnvgh9tuax973kq0w; -- medication_task_log_id -> medication_task_logs
ALTER TABLE batch_expenses DROP COLUMN batch_alarm_id;
ALTER TABLE batch_expenses DROP COLUMN medication_task_log_id;

-- 4. The feature's own tables.
DROP TABLE IF EXISTS medication_task_logs;
DROP TABLE IF EXISTS batch_medicine_dosage_snapshot;
DROP TABLE IF EXISTS batch_alarms;

-- 5. The Quartz job store, used exclusively by the per-batch medicine alarm
--    scheduling (SchedulingConfig's own comment: "Quartz ... is reserved for
--    the per-batch dynamic medicine alarms"). See
--    db/migration/quartz_schema_mysql_innodb.sql for what these were.
DROP TABLE IF EXISTS QRTZ_FIRED_TRIGGERS;
DROP TABLE IF EXISTS QRTZ_PAUSED_TRIGGER_GRPS;
DROP TABLE IF EXISTS QRTZ_SCHEDULER_STATE;
DROP TABLE IF EXISTS QRTZ_LOCKS;
DROP TABLE IF EXISTS QRTZ_SIMPLE_TRIGGERS;
DROP TABLE IF EXISTS QRTZ_SIMPROP_TRIGGERS;
DROP TABLE IF EXISTS QRTZ_CRON_TRIGGERS;
DROP TABLE IF EXISTS QRTZ_BLOB_TRIGGERS;
DROP TABLE IF EXISTS QRTZ_TRIGGERS;
DROP TABLE IF EXISTS QRTZ_JOB_DETAILS;
DROP TABLE IF EXISTS QRTZ_CALENDARS;
