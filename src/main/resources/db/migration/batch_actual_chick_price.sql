-- Manual migration (run once): the actual (farmer-editable) per-chick price,
-- alongside estimation_batch_feed_price's existing actual feed-bag prices.
-- Hibernate ddl-auto=update auto-adds this on a running app; this script
-- covers a populated production DB and documents the schema. Matches the
-- db/migration/*.sql manual convention (not auto-applied by Flyway).
--
-- Previously the chick line of the actual/incurred cost calculation (profit
-- analysis, variance report) silently floated with whatever
-- estimation_base_config.price_per_chick said AT READ TIME, because there was
-- no per-batch actual column to read instead -- unlike the three feed prices,
-- which the farmer could already correct on the cost page. That made the
-- chick cost line un-editable and inconsistent with an admin re-pricing
-- day-old chicks after a batch had already bought and locked in its own.

ALTER TABLE estimation_batch_feed_price
    ADD COLUMN price_per_chick DECIMAL(10, 2) NULL;

-- Back-fill existing locked batches so their actual chick price starts equal
-- to what was frozen at lock time (their own estimate), not NULL -- the same
-- "actual and estimate start life identical" rule every other column here
-- already follows.
UPDATE estimation_batch_feed_price
   SET price_per_chick = estimated_price_per_chick
 WHERE price_per_chick IS NULL;
