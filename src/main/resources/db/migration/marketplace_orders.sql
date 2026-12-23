-- Manual migration (run once) for the Seller order & notification system:
-- buyer orders placed against a seller's sell post, with the payment slip and
-- the last 6 digits of the transfer reference. Hibernate ddl-auto=update
-- auto-adds this on a running app; this script covers a populated production
-- DB and documents the schema. Matches the db/migration/*.sql manual
-- convention (not auto-applied by Flyway).

CREATE TABLE IF NOT EXISTS marketplace_orders (
    id                     BIGINT        NOT NULL AUTO_INCREMENT,
    sales_post_id          BIGINT        NOT NULL,
    seller_id              BIGINT        NOT NULL,
    buyer_id               BIGINT        NOT NULL,

    -- Buyer contact snapshot, taken at order time (see MarketplaceOrder's
    -- class javadoc for why almost everything here is a snapshot).
    buyer_name             VARCHAR(150)  NOT NULL,
    buyer_phone            VARCHAR(30)   NOT NULL,
    buyer_location         VARCHAR(255)  NULL,

    quantity               INT           NOT NULL,
    average_weight         DECIMAL(10,2) NULL,
    weight_unit            VARCHAR(10)   NULL,
    unit_price             DECIMAL(12,2) NOT NULL,
    price_unit             VARCHAR(20)   NOT NULL,
    total_amount           DECIMAL(14,2) NOT NULL,

    payment_method_name    VARCHAR(50)   NULL,
    payment_account_number VARCHAR(50)   NULL,
    payment_screenshot_url VARCHAR(500)  NOT NULL,
    -- Last 6 digits only, deliberately -- enough for the seller to match the
    -- transfer in their own wallet history without storing a full reference.
    transaction_last6      VARCHAR(6)    NOT NULL,

    status                 VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    rejection_reason       VARCHAR(500)  NULL,
    -- Drives the sidebar bell on "မိမိ၏အရောင်းမှတ်တမ်းနှင့် အော်ဒါများ".
    seen_by_seller         TINYINT(1)    NOT NULL DEFAULT 0,
    -- Buyer-side mirror, tracking the seller's *answer*: 1 at creation, set
    -- to 0 when the seller accepts/rejects, back to 1 when the buyer opens
    -- their Order History. Drives the badge on "အော်ဒါ မှတ်တမ်း".
    response_seen_by_buyer TINYINT(1)    NOT NULL DEFAULT 1,

    ordered_at             DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at           DATETIME      NULL,

    PRIMARY KEY (id),
    KEY idx_mo_seller_status (seller_id, status),
    KEY idx_mo_buyer (buyer_id),
    KEY idx_mo_post (sales_post_id),
    CONSTRAINT fk_mo_sales_post FOREIGN KEY (sales_post_id) REFERENCES sales_posts (id),
    CONSTRAINT fk_mo_seller     FOREIGN KEY (seller_id)     REFERENCES users (id),
    CONSTRAINT fk_mo_buyer      FOREIGN KEY (buyer_id)      REFERENCES users (id)
) ENGINE = InnoDB;

-- Legacy sell posts priced per viss with no average weight cannot be ordered
-- against (MarketplaceOrderServiceImpl.computeTotal refuses them, since a
-- per-viss price times an unknown weight is not a number). createPost now
-- requires the weight, so this only affects rows created before that rule.
-- Review these and have the sellers fill in an average weight:
--   SELECT id, title, creator_id FROM sales_posts
--    WHERE status = 'APPROVED'
--      AND COALESCE(price_unit, 'PER_VISS') = 'PER_VISS'
--      AND (average_weight IS NULL OR average_weight <= 0);
