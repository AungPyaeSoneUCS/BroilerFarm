-- ပရီမီယံ ပေးသွင်းမှု ငွေလွှဲနံပါတ် (last 6 digits) --------------------------
--
-- Adds payment_transactions.transaction_last6 plus the UNIQUE index that makes
-- a reused transfer reference impossible.
--
-- The COLUMN itself does not strictly need this script:
-- spring.jpa.hibernate.ddl-auto=update creates it from the
-- PaymentTransaction.transactionLast6 mapping on the next start. It is included
-- anyway so a DBA reading db/migration/ sees the whole change in one place, and
-- because ddl-auto cannot be relied on in a deployment that turns it off.
--
-- The INDEX genuinely does need this script. It is deliberately NOT declared as
-- unique = true on the entity: ddl-auto=update would attempt to create it on
-- every startup and FAIL on a database that already contains duplicate values,
-- and with ddl-auto in play a failure there stops the application from booting.
-- Shipping it here keeps that failure in a script you run deliberately, after
-- the pre-check in step 2. Same reasoning, same shape as
-- db/migration/unique_transaction_last6.sql for marketplace_orders.
--
-- NOTE: this project runs MySQL (see spring.datasource.url), so the syntax
-- below is MySQL's -- unlike unique_transaction_last6.sql, which was written
-- against Postgres (STRING_AGG, CREATE INDEX CONCURRENTLY). Neither of those
-- exists in MySQL; the equivalents are GROUP_CONCAT and plain CREATE INDEX
-- (MySQL 8 performs it online by default).


-- Step 1 -- add the column. Nullable on purpose: every request submitted before
-- this feature existed has no transfer reference to record, and the service
-- layer treats blank as null rather than rejecting an older client.
ALTER TABLE payment_transactions
    ADD COLUMN transaction_last6 VARCHAR(6) NULL COMMENT 'last 6 digits of the farmer transfer reference';


-- Step 2 -- find existing duplicates. If this returns any rows, resolve them
-- before running step 3; the index creation will fail while duplicates exist.
SELECT transaction_last6,
       COUNT(*)                 AS occurrences,
       MIN(id)                  AS keep_id,
       GROUP_CONCAT(id ORDER BY id) AS all_transaction_ids
FROM payment_transactions
WHERE transaction_last6 IS NOT NULL
GROUP BY transaction_last6
HAVING COUNT(*) > 1
ORDER BY occurrences DESC;


-- Step 3 -- add the constraint. Only after step 2 returns nothing.
--
-- NULLs are exempt from UNIQUE in MySQL, so the pre-existing rows left at NULL
-- by step 1 do not collide with each other.
CREATE UNIQUE INDEX uk_payment_transactions_transaction_last6
    ON payment_transactions (transaction_last6);


-- Rollback:
--   DROP INDEX uk_payment_transactions_transaction_last6 ON payment_transactions;
--   ALTER TABLE payment_transactions DROP COLUMN transaction_last6;
--
-- Scope caveat, identical to the marketplace one: this column holds only the
-- LAST SIX digits of a reference, so the space is 1,000,000 values and two
-- genuinely unrelated transfers CAN collide. If real collisions start being
-- reported, scope the index to the payer instead -- it still blocks the reuse
-- this is meant to catch:
--   DROP INDEX uk_payment_transactions_transaction_last6 ON payment_transactions;
--   CREATE UNIQUE INDEX uk_payment_transactions_user_txn
--       ON payment_transactions (user_id, transaction_last6);
