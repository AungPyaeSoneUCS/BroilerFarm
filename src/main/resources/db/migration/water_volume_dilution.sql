-- Water volume for medicine dilution.
--
-- Only ONE new column is needed for this whole feature. The admin's per-range
-- water volume is NOT a new table or column: it is stored as another
-- system_configurations row under the existing key scheme,
--     medicine.<NORM>.R<n>.water_volume
-- alongside start_day / end_day / daily_total_dosage / note. Nothing to
-- migrate for it, and ranges saved before this feature simply have no such row
-- (read as "not configured", never as zero).
--
-- The column below stores the FROZEN 07:00 snapshot of the scaled water volume
-- next to the dose it belongs to, so a task row always describes one internally
-- consistent mix.
--
-- The project runs spring.jpa.hibernate.ddl-auto=update, so Hibernate will add
-- this column automatically on the next boot. This script exists for
-- environments where DDL is applied deliberately rather than by the ORM, and is
-- safe to run more than once.

-- MySQL 8.0 has no "ADD COLUMN IF NOT EXISTS", so guard on information_schema.
SET @ddl := (
    SELECT IF(
        EXISTS(
            SELECT 1 FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME   = 'medication_task_logs'
               AND COLUMN_NAME  = 'water_volume_at_trigger'
        ),
        'SELECT ''medication_task_logs.water_volume_at_trigger already exists -- skipped''',
        'ALTER TABLE medication_task_logs
             ADD COLUMN water_volume_at_trigger DECIMAL(12,2) NULL
             AFTER calculated_dose'
    )
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- NULLABLE on purpose, and NOT backfilled to 0.
--
-- NULL means "the admin configured no water volume for this medicine's age
-- range". That has to stay distinguishable from a real configured value of
-- zero: the farmer-facing sentence drops the "ရေ ... လီတာဖြင့် ဖျော်" clause
-- entirely on NULL, whereas a 0 would render as an instruction to dilute the
-- dose in no water at all. Backfilling existing rows with 0 would turn every
-- historical task into that false instruction, so they are deliberately left
-- NULL.
