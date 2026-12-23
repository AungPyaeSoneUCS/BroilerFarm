-- ============================================================================
-- license_address_and_resubmit.sql
--
-- DESTINATION: src/main/resources/db/migration/license_address_and_resubmit.sql
-- (alongside license_management.sql and the other migrations)
--
-- Adds the detailed address the new licence form collects, and widens the
-- history action column for the two new enum names.
--
-- RUN AFTER: license_management.sql
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Detailed address (ကျေးရွာ / ရပ်ကွက်၊ မြို့နယ်).
--
-- Nullable, and deliberately NOT added to license_history. That table snapshots
-- capacity / issue_date / expiry_date / status / document_url -- the fields an
-- approval decision actually turns on. Address is descriptive: a farmer fixing
-- a misspelled village name before verification is not an audit event, and
-- storing it in every snapshot would pad the history without making any past
-- decision more explicable.
--
-- `region` stays a plain VARCHAR rather than becoming a FK to a regions table.
-- The list is static reference data that lives in
-- shared/assets/js/myanmar-locations.js -- same rationale as the hardcoded
-- BatchTier level names -- and no admin screen edits it.
-- ---------------------------------------------------------------------------
ALTER TABLE licenses
    ADD COLUMN address VARCHAR(255) NULL AFTER region;

-- ---------------------------------------------------------------------------
-- 2. Room for the new LicenseHistoryAction names.
--
-- The longest existing value is RENEWAL_AND_CAPACITY_CHANGE (27 chars);
-- RESUBMITTED and CORRECTED are shorter, so this is only needed if the column
-- was created narrower than 30. Check first and skip if it is already wide
-- enough -- MySQL rewrites the table for this and license_history grows
-- forever by design.
--
--   SELECT CHARACTER_MAXIMUM_LENGTH
--     FROM information_schema.COLUMNS
--    WHERE TABLE_NAME = 'license_history' AND COLUMN_NAME = 'action';
-- ---------------------------------------------------------------------------
ALTER TABLE license_history
    MODIFY COLUMN action VARCHAR(40) NOT NULL;

-- ---------------------------------------------------------------------------
-- 3. NOT DONE, on purpose: nothing here relaxes uk_licenses_license_no.
--
-- The resubmit path REUSES the rejected row rather than inserting a second one,
-- so the unique key stays intact and stays meaningful: one row per real-world
-- document. Dropping it to let a farmer "re-add" a rejected number would make
-- the licence number stop identifying anything, and would scatter one
-- document's history across several rows.
-- ---------------------------------------------------------------------------
