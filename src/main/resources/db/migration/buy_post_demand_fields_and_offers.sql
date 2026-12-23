-- Manual migration (run once against an existing database) for the
-- Buyer Buy Post / Demand Post feature.
--
-- Hibernate ddl-auto=update auto-adds the new nullable columns and creates the
-- buy_request_offers table on a running app, but it will NOT backfill a value
-- for the NOT NULL demand_status column on pre-existing buy_requests rows, nor
-- guarantee ordering. Run this script first on a populated production DB.
--
-- Matches the existing manual-SQL convention in this db/migration/ folder
-- (these scripts are not auto-applied by Flyway/Liquibase). Safe to run on a
-- fresh schema too, though ddl-auto will already have created these objects.

-- 1. New demand-post detail + lifecycle columns on buy_requests.
ALTER TABLE buy_requests
    ADD COLUMN size_weight        VARCHAR(120)   NULL,
    ADD COLUMN target_price       DECIMAL(12,2)  NULL,
    ADD COLUMN required_date      DATE           NULL,
    ADD COLUMN demand_status      VARCHAR(20)    NOT NULL DEFAULT 'OPEN',
    ADD COLUMN fulfilled_at       DATETIME       NULL,
    ADD COLUMN fulfilled_with_offer_id BIGINT    NULL;

-- Existing rows: treat every pre-existing request as an open demand.
UPDATE buy_requests SET demand_status = 'OPEN' WHERE demand_status IS NULL OR demand_status = '';

-- 2. Farmer offers / proposals against a demand post.
CREATE TABLE IF NOT EXISTS buy_request_offers (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    buy_request_id   BIGINT        NOT NULL,
    farmer_id        BIGINT        NOT NULL,
    batch_id         BIGINT        NULL,
    offered_price    DECIMAL(12,2) NULL,
    offered_quantity INT           NULL,
    message          TEXT          NULL,
    status           VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    responded_at     DATETIME      NULL,
    created_date     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_bro_buy_request (buy_request_id),
    KEY idx_bro_farmer (farmer_id),
    CONSTRAINT fk_bro_buy_request FOREIGN KEY (buy_request_id) REFERENCES buy_requests (id),
    CONSTRAINT fk_bro_farmer      FOREIGN KEY (farmer_id)      REFERENCES users (id),
    CONSTRAINT fk_bro_batch       FOREIGN KEY (batch_id)       REFERENCES batches (id)
) ENGINE = InnoDB;

-- 3. Winning-offer back-reference on buy_requests (added after the table exists).
ALTER TABLE buy_requests
    ADD CONSTRAINT fk_buy_request_fulfilled_offer
        FOREIGN KEY (fulfilled_with_offer_id) REFERENCES buy_request_offers (id);
