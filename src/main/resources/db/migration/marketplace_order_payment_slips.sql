-- Manual migration (run once) for the multi-slip order payment workflow.
--
-- KPay caps a single transfer at 10 lakh (1,000,000) MMK, so an order whose
-- total exceeds that (the platform allows up to 50 lakh / 5,000,000 MMK) is
-- now paid in several transfers -- one marketplace_order_payment_slips row
-- per transfer, each with its own amount, full transaction reference, and
-- slip image. This replaces the old single
-- marketplace_orders.payment_screenshot_url / .transaction_last6 pair for
-- every order placed after this shipped; those two columns are kept for
-- orders placed before it (see MarketplaceOrder's class javadoc) and simply
-- go unused (NULL) on every order from here on.
--
-- Hibernate ddl-auto=update auto-creates the new table on a running app; this
-- script covers a populated production DB and documents the schema. Matches
-- the db/migration/*.sql manual convention (not auto-applied by Flyway).
--
-- RUN STEP 2 BEFORE deploying the app code that stops writing
-- payment_screenshot_url / transaction_last6 -- ddl-auto=update will not
-- relax an existing NOT NULL column on its own (see
-- db/migration/unique_transaction_last6.sql's note on the same limitation),
-- so until step 2 runs, every new order INSERT fails with a NOT NULL
-- violation on whichever of the two columns ddl-auto left alone.

-- Step 1 -- the new table.
CREATE TABLE IF NOT EXISTS marketplace_order_payment_slips (
    id                     BIGINT        NOT NULL AUTO_INCREMENT,
    marketplace_order_id   BIGINT        NOT NULL,
    -- 1-based entry order, preserved so the seller's verification table and
    -- the buyer's voucher both list transfers the same way every time.
    sequence_no            INT           NOT NULL,
    transfer_amount        DECIMAL(14,2) NOT NULL,
    transaction_reference  VARCHAR(100)  NOT NULL,
    slip_image_url         VARCHAR(500)  NOT NULL,

    PRIMARY KEY (id),
    KEY idx_mops_order (marketplace_order_id),
    CONSTRAINT fk_mops_order FOREIGN KEY (marketplace_order_id)
        REFERENCES marketplace_orders (id)
) ENGINE = InnoDB;

-- Uniqueness guard for the transaction reference, replacing
-- uk_marketplace_orders_transaction_last6 (see unique_transaction_last6.sql)
-- for the same reason: one reference identifies one real transfer, so it
-- must never appear on two slips. The app-level check
-- (MarketplaceOrderServiceImpl.buildPaymentSlips /
-- MarketplaceOrderPaymentSlipRepository.existsByTransactionReference) gives
-- the buyer a readable message; this index is what actually makes duplicates
-- impossible under concurrent submission.
--
-- Safe to create immediately -- the table is new and empty, so there is
-- nothing to deduplicate first (unlike unique_transaction_last6.sql, which
-- had to check an already-populated column).
CREATE UNIQUE INDEX uk_mops_transaction_reference
    ON marketplace_order_payment_slips (transaction_reference);


-- Step 2 -- relax the two legacy marketplace_orders columns the new workflow
-- no longer populates. Run this once; it's the piece ddl-auto=update cannot
-- do for you.
ALTER TABLE marketplace_orders
    MODIFY COLUMN payment_screenshot_url VARCHAR(500) NULL,
    MODIFY COLUMN transaction_last6      VARCHAR(6)   NULL;

-- uk_marketplace_orders_transaction_last6, if it was ever created via
-- unique_transaction_last6.sql, can stay: MySQL and Postgres both treat NULL
-- as distinct from any other value in a unique index, so every future order
-- (which now leaves this column NULL) passes it for free. No need to drop it.
