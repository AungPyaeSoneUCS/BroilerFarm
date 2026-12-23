-- ငွေလွှဲနံပါတ် uniqueness ------------------------------------------------
--
-- The service layer (MarketplaceOrderServiceImpl.normalizeLast6) rejects a
-- reused transaction number with a readable message, but a check-then-insert
-- cannot be atomic on its own: two buyers submitting the same number at the
-- same instant can both pass it. This index is what actually makes duplicates
-- impossible.
--
-- Deliberately NOT declared as `unique = true` on MarketplaceOrder.
-- spring.jpa.hibernate.ddl-auto=update would try to create this index on every
-- startup, and on a database that already contains duplicates it FAILS -- which
-- with ddl-auto in play means the application does not start. Shipping it as a
-- migration keeps that failure in a script you run deliberately, with the
-- pre-check below, instead of in the boot sequence.
--
-- RUN STEP 1 FIRST. If it returns any rows, resolve them before step 2:
-- the index creation will fail while duplicates exist.


-- Step 1 -- find existing duplicates.
SELECT transaction_last6, COUNT(*) AS occurrences, MIN(id) AS keep_id,
       STRING_AGG(id::text, ', ' ORDER BY id) AS all_order_ids
FROM marketplace_orders
GROUP BY transaction_last6
HAVING COUNT(*) > 1
ORDER BY occurrences DESC;


-- Step 2 -- add the constraint. Only after step 1 returns nothing.
--
-- CONCURRENTLY avoids holding a write lock on marketplace_orders while the
-- index builds. It cannot run inside a transaction block, so execute this
-- statement on its own.
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS uk_marketplace_orders_transaction_last6
    ON marketplace_orders (transaction_last6);


-- Rollback, if a legitimate collision proves the constraint too strict:
--   DROP INDEX CONCURRENTLY IF EXISTS uk_marketplace_orders_transaction_last6;
--
-- See the note in MarketplaceOrderRepository.existsByTransactionLast6: this
-- column holds only the LAST SIX DIGITS of a transfer reference, so the space
-- is 1,000,000 values and unrelated transfers CAN legitimately collide. If that
-- starts happening, scope the index to (seller_id, transaction_last6) instead,
-- which still blocks the reuse this is meant to prevent:
--   CREATE UNIQUE INDEX CONCURRENTLY uk_marketplace_orders_seller_txn
--       ON marketplace_orders (seller_id, transaction_last6);
