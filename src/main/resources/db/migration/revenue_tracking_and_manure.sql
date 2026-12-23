-- Manual migration (run once) for Part 2 of the batch actual cost/profit
-- module: offline farm-gate sales and (optional) manure revenue.
-- Hibernate ddl-auto=update auto-creates these on a running app; this script
-- covers a populated production DB and documents the schema. Matches the
-- db/migration/*.sql manual convention (not auto-applied by Flyway).

-- 1. ခြံမှ တိုက်ရိုက် ရောင်းချမှု. total_amount is stored, not derived: it is
--    what the buyer actually paid, and a farm-gate deal is often rounded or
--    discounted away from quantity x weight x price.
CREATE TABLE IF NOT EXISTS offline_sales (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    batch_id       BIGINT        NOT NULL,
    buyer_name     VARCHAR(150)  NULL,
    buyer_phone    VARCHAR(30)   NULL,
    quantity       INT           NOT NULL,
    average_weight DECIMAL(10,2) NULL,
    weight_unit    VARCHAR(10)   NULL,
    unit_price     DECIMAL(12,2) NOT NULL,
    price_unit     VARCHAR(20)   NOT NULL,
    total_amount   DECIMAL(14,2) NOT NULL,
    sale_date      DATE          NOT NULL,
    note           VARCHAR(255)  NULL,
    created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_offline_sales_batch (batch_id),
    CONSTRAINT fk_offline_sales_batch FOREIGN KEY (batch_id) REFERENCES batches (id)
) ENGINE = InnoDB;

-- 2. ကြက်ချေး ရောင်းရငွေ -- at most one row per batch.
--
--    bag_count and price_per_bag are BOTH NULLABLE by design. Manure income is
--    optional, and a farmer who has counted the bags but not agreed a price
--    must be able to save that much without inventing a number. NULL means
--    "not recorded", which is NOT the same as zero: the revenue getter treats
--    either missing half as no-revenue-yet and returns 0, so the profit
--    arithmetic never sees a null and never divides by an invented price.
CREATE TABLE IF NOT EXISTS batch_manure_revenue (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    batch_id      BIGINT        NOT NULL,
    bag_count     INT           NULL,
    price_per_bag DECIMAL(12,2) NULL,
    note          VARCHAR(255)  NULL,
    updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_manure_batch (batch_id),
    CONSTRAINT fk_manure_batch FOREIGN KEY (batch_id) REFERENCES batches (id)
) ENGINE = InnoDB;

-- Revenue and sold-count queries filter marketplace_orders on status + batch
-- through either source, so index the status alongside the id.
CREATE INDEX idx_mo_status ON marketplace_orders (status);
