-- ============================================================================
-- DESTINATION:
--   src/main/resources/db/migration/audit_fixes_2026_08.sql
--
-- Manual migration (run once). Follows the same convention as
-- license_management.sql -- NOT auto-applied by Flyway.
--
-- TAKE A BACKUP FIRST. Steps 1 and 3 will FAIL on a database that already
-- contains the duplicate/oversized rows they are adding constraints against;
-- that is deliberate. Run the diagnostic SELECT that precedes each one, fix
-- what it reports, then apply the constraint.
--
-- ORDER MATTERS: diagnose -> clean -> constrain.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. BATCHES: one batch number per farm
--
-- This is the real guard behind FarmServiceImpl.startNextBatch's new
-- pessimistic lock. The lock serialises two concurrent "start next batch"
-- calls; this constraint is what makes the invariant impossible to violate
-- even if a future call site forgets the lock, or a row is inserted by hand.
--
-- Without it, two double-clicked requests both read max(batch_number) = 2 and
-- both insert a batch 3. After that, "the farm's latest batch" is whichever
-- row the database happens to return first, and the farm is running two
-- overlapping cycles in one physical shed -- with two sets of medicine alarms,
-- two daily-log streams, and a mortality ledger split across both.
-- ---------------------------------------------------------------------------

-- 1a. DIAGNOSE. Run this on its own first. Every row it returns is a farm that
--     already has duplicate run numbers and must be reconciled by hand -- there
--     is no safe automatic answer, because deciding which of two batch-3 rows
--     is the real one requires looking at its daily logs and sales.
--
-- SELECT farm_id, batch_number, COUNT(*) AS duplicates,
--        GROUP_CONCAT(id ORDER BY id) AS batch_ids
--   FROM batches
--  WHERE farm_id IS NOT NULL AND batch_number IS NOT NULL
--  GROUP BY farm_id, batch_number
-- HAVING COUNT(*) > 1;

-- 1b. CONSTRAIN. Only after 1a returns nothing.
--
--     NULLs are not compared by a MySQL UNIQUE index, so legacy batches with a
--     NULL farm_id (rows predating farms) are unaffected and stay insertable.
ALTER TABLE batches
    ADD CONSTRAINT uk_batches_farm_number UNIQUE (farm_id, batch_number);


-- ---------------------------------------------------------------------------
-- 2. BATCHES: the licence snapshot column
--
-- license_management.sql step 3 already adds this. Kept here, guarded, for
-- databases where that migration was applied only in part -- the column was
-- never mapped in the Batch entity until now, so it has been silently NULL on
-- every row regardless.
--
-- If step 3 of license_management.sql has already run, MySQL will report
-- "Duplicate column name 'license_id'" and you can skip this block.
-- ---------------------------------------------------------------------------

-- ALTER TABLE batches
--     ADD COLUMN license_id BIGINT NULL AFTER farm_id,
--     ADD KEY idx_batches_license (license_id),
--     ADD CONSTRAINT fk_batches_license FOREIGN KEY (license_id) REFERENCES licenses (id);

-- 2b. BACKFILL the snapshot for existing runs, from the farm's current licence.
--
--     An approximation, and knowingly so: it records the licence the farm holds
--     TODAY, not necessarily the one in force when the flock was placed. For
--     runs that started before licences existed there is no better source, and
--     a populated column that is approximately right beats a NULL one that
--     answers nothing. Every batch created from now on gets a true snapshot,
--     written once at creation by BatchServiceImpl.createBatchForFarm.
UPDATE batches b
  JOIN farms f ON f.id = b.farm_id
   SET b.license_id = f.license_id
 WHERE b.license_id IS NULL
   AND f.license_id IS NOT NULL;


-- ---------------------------------------------------------------------------
-- 3. FARMS: make the capacity allocation usable
--
-- LicenseGuard.assertChickenCountFits SKIPS its check entirely (with a WARN
-- line) for any farm whose farm_capacity is NULL, so until this backfill runs
-- the per-farm hard cap is not enforced for legacy farms. That is a deliberate
-- choice -- refusing outright would strand them -- but it is meant to be
-- temporary.
-- ---------------------------------------------------------------------------

-- 3a. DIAGNOSE: farms with no allocation yet.
--
-- SELECT id, farmer_id, farm_name, license_id, initial_chicken_count
--   FROM farms
--  WHERE farm_capacity IS NULL;

-- 3b. BACKFILL from the intended flock size. The conservative reading: it
--     claims no more licence headroom than the farmer was already using.
UPDATE farms
   SET farm_capacity = initial_chicken_count
 WHERE farm_capacity IS NULL
   AND initial_chicken_count IS NOT NULL
   AND initial_chicken_count > 0;

-- 3c. DIAGNOSE: licences whose farms now over-allocate them.
--
--     Expect hits. Every farm registered while LicenseGuard was dead code
--     bypassed assertCapacityFits completely, so the sum of allocations under
--     a licence can legitimately exceed its ceiling right now. Nothing here
--     fixes that automatically -- the choice is between raising the licence
--     (an approved capacity-change request) and reducing a farm, and only the
--     farmer and admin can make it.
--
--     Leave these as they are and they will not break: assertCapacityFits only
--     runs when a NEW farm is registered, and it will correctly refuse to make
--     the overage worse.
--
-- SELECT l.id            AS license_id,
--        l.license_no,
--        l.capacity      AS license_capacity,
--        SUM(f.farm_capacity) AS allocated,
--        SUM(f.farm_capacity) - l.capacity AS overage,
--        COUNT(f.id)     AS farm_count
--   FROM licenses l
--   JOIN farms f ON f.license_id = l.id
--  GROUP BY l.id, l.license_no, l.capacity
-- HAVING SUM(f.farm_capacity) > l.capacity;


-- ---------------------------------------------------------------------------
-- 4. SELL POSTS: retire listings stranded on already-completed batches
--
-- One-off cleanup for the day-50 hole. Before this fix, cycle-end completion
-- never touched a batch's marketplace listings, so an APPROVED post with stock
-- on a COMPLETED batch stayed on the public feed indefinitely and kept taking
-- orders. Going forward PremiumExpiryCronJob.completeAtCycleEnd retires them,
-- and SalesPostServiceImpl.listPosts filters them out as a second line -- but
-- neither goes back and cleans up the posts already stranded.
--
-- Quantity 0 is this codebase's existing "sold out" signal: the post drops out
-- of the public feed while staying visible in the seller's own list and the
-- admin audit trail. Preferred over deleting the row, which would erase
-- history, or a new status, which would need an enum change.
-- ---------------------------------------------------------------------------

-- 4a. DIAGNOSE first -- this shows exactly what 4b will zero.
--
-- SELECT sp.id, sp.title, sp.quantity, sp.status,
--        b.id AS batch_id, b.status AS batch_status, b.start_date
--   FROM sales_posts sp
--   JOIN batches b ON b.id = sp.batch_id
--  WHERE sp.quantity > 0
--    AND sp.status IN ('PENDING', 'APPROVED')
--    AND b.status <> 'ACTIVE';

UPDATE sales_posts sp
  JOIN batches b ON b.id = sp.batch_id
   SET sp.quantity = 0
 WHERE sp.quantity > 0
   AND sp.status IN ('PENDING', 'APPROVED')
   AND b.status <> 'ACTIVE';

-- 4b. The same cleanup for open offers on completed batches. WITHDRAWN is the
--     existing terminal state for an offer the farmer can no longer honour;
--     the buyer sees it leave their pending list rather than being able to
--     accept a promise of birds that are no longer sellable.
UPDATE buy_request_offers o
  JOIN batches b ON b.id = o.batch_id
   SET o.status = 'WITHDRAWN'
 WHERE o.status = 'PENDING'
   AND b.status <> 'ACTIVE';


-- ---------------------------------------------------------------------------
-- 5. AFTER THE BACKFILL IS REVIEWED
--
-- A farm with no licence is the exact state the licence feature exists to
-- prevent. Once step 3 of license_management.sql has been completed and its
-- generated rows reviewed, close the door for good:
--
-- ALTER TABLE farms MODIFY COLUMN license_id BIGINT NOT NULL;
--
-- Do NOT run this while any farm still has a NULL license_id -- it will fail,
-- and it should.
-- ---------------------------------------------------------------------------
