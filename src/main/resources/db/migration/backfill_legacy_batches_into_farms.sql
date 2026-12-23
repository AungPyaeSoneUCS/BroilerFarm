-- Manual one-off backfill (run once against an existing database).
--
-- Before the Farm/multi-batch redesign, a Batch belonged directly to a farmer
-- with no owning Farm. Those legacy rows have batches.farm_id IS NULL and are
-- therefore invisible on the new farm-centric "My Farms" page (GET /api/v1/farms
-- lists farms, not orphan batches). This script wraps each orphan batch in its
-- OWN new farm as batch number 1 -- the least surprising mapping, since legacy
-- batches were standalone and had no sequential grouping.
--
-- Ordering: run this AFTER the app has started at least once on the new code,
-- so Hibernate (ddl-auto=update) has already created the `farms` table and the
-- batches.farm_id / batches.batch_number columns. Matches the manual-SQL
-- convention in this db/migration/ folder (not auto-applied by Flyway/Liquibase).
--
-- MySQL/InnoDB (see quartz_schema_mysql_innodb.sql). Safe to re-run: the
-- WHERE farm_id IS NULL guards keep it from double-wrapping already-linked
-- batches. (Step 4's DROP COLUMN will error on a second run only because the
-- temp column is already gone -- harmless.)

-- 1. Temporary link column so we can map each new farm back to its source batch.
ALTER TABLE farms ADD COLUMN legacy_batch_id BIGINT NULL;

-- 2. Create one farm per orphan batch, copying its identity across.
INSERT INTO farms (farmer_id, farm_name, initial_chicken_count, created_date, legacy_batch_id)
SELECT b.farmer_id,
       COALESCE(NULLIF(TRIM(b.batch_name), ''), CONCAT('Farm #', b.id)),
       b.initial_chicken_count,
       COALESCE(b.created_date, NOW()),
       b.id
FROM batches b
WHERE b.farm_id IS NULL;

-- 3. Link each orphan batch to its new farm as run number 1.
UPDATE batches b
JOIN farms f ON f.legacy_batch_id = b.id
SET b.farm_id = f.id,
    b.batch_number = 1
WHERE b.farm_id IS NULL;

-- 4. Drop the temporary link column.
ALTER TABLE farms DROP COLUMN legacy_batch_id;
