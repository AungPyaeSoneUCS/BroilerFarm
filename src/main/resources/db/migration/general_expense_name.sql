-- Manual migration (run once) for Part 1 of the batch actual cost/profit
-- module: အထွေထွေ ကုန်ကျစရိတ် rows need a short name of their own.
-- Hibernate ddl-auto=update auto-adds this on a running app; this script
-- covers a populated production DB and documents the schema. Matches the
-- db/migration/*.sql manual convention (not auto-applied by Flyway).

ALTER TABLE batch_expenses
    ADD COLUMN expense_name VARCHAR(150) NULL;

-- Rows that already exist are medicine costs written by
-- MedicineEstimationServiceImpl when a task was completed (batch_alarm_id is
-- set). They describe themselves through `description` and are deliberately
-- excluded from the general-expense list, so they are left with a NULL name
-- rather than being back-filled with a guess.
--
-- Any pre-existing row with NO alarm was entered manually before this column
-- existed; it will now surface in the general-expense list with a blank name.
-- Review and name those:
--   SELECT id, batch_id, description, amount, expense_date
--     FROM batch_expenses
--    WHERE batch_alarm_id IS NULL AND (expense_name IS NULL OR expense_name = '');

-- Speeds up the general-expense list, which always filters on this pair.
CREATE INDEX idx_batch_expenses_batch_alarm ON batch_expenses (batch_id, batch_alarm_id);
