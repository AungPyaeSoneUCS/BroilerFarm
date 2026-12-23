-- Manual migration (run once) for Phase 1 of the Seller/Buyer marketplace:
-- sell-post seller fields (batch/farm/weight/price-unit) + per-user payment
-- methods. Hibernate ddl-auto=update auto-adds these on a running app; this
-- script covers a populated production DB and documents the schema. Matches
-- the db/migration/*.sql manual convention (not auto-applied by Flyway).

-- 1. Sell-post seller fields.
ALTER TABLE sales_posts
    ADD COLUMN price_unit     VARCHAR(20)   NULL,
    ADD COLUMN batch_id       BIGINT        NULL,
    ADD COLUMN farm_address   VARCHAR(500)  NULL,
    ADD COLUMN average_weight DECIMAL(10,2) NULL,
    ADD COLUMN weight_unit    VARCHAR(10)   NULL;

-- Legacy rows: default the unit interpretation to per-viss / viss.
UPDATE sales_posts SET price_unit  = 'PER_VISS' WHERE price_unit  IS NULL;
UPDATE sales_posts SET weight_unit = 'VISS'     WHERE weight_unit IS NULL;

ALTER TABLE sales_posts
    ADD CONSTRAINT fk_sales_post_batch FOREIGN KEY (batch_id) REFERENCES batches (id);

-- 2. Per-user payment methods (Seller side).
CREATE TABLE IF NOT EXISTS user_payment_methods (
    id             BIGINT      NOT NULL AUTO_INCREMENT,
    user_id        BIGINT      NOT NULL,
    method_name    VARCHAR(50) NOT NULL,
    account_name   VARCHAR(100) NULL,
    account_number VARCHAR(50) NOT NULL,
    display_order  INT         NOT NULL DEFAULT 0,
    created_at     DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_upm_user (user_id),
    CONSTRAINT fk_upm_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE = InnoDB;
