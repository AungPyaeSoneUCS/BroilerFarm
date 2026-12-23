-- Manual migration (run once) for Part 3 of the batch actual cost/profit
-- module: the smart over-budget warning threshold.
-- Matches the db/migration/*.sql manual convention (not auto-applied by
-- Flyway); system_configurations itself is created by ddl-auto=update.

-- ကုန်ကျစရိတ် ကျော်လွန်မှု သတိပေးချက် ကန့်သတ်ချက် (ရာခိုင်နှုန်း).
-- CostVarianceServiceImpl reads this key and falls back to 10 when the row is
-- absent, so seeding it is what makes the number visible/editable to an admin
-- (Admin -> system configurations) rather than a constant buried in code.
-- A zero or negative value would fire on every batch forever, so the service
-- treats those as misconfiguration and falls back to the default too.
INSERT INTO system_configurations (config_key, config_value, description, updated_at)
SELECT 'COST_VARIANCE_WARNING_THRESHOLD_PERCENT', '10',
       'Actual-vs-estimate overrun percentage that triggers the batch cost warning (ကုန်ကျစရိတ် ကျော်လွန်မှု သတိပေးချက် ကန့်သတ်ချက်, %).',
       NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM system_configurations
    WHERE config_key = 'COST_VARIANCE_WARNING_THRESHOLD_PERCENT'
);
