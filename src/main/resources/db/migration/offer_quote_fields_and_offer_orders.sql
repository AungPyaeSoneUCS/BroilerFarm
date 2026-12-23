-- Manual migration (run once) for the demand-post negotiation flow:
-- a farmer's offer becomes a firm, priceable quote, and a buyer accepting one
-- checks out into a real marketplace_orders row. Hibernate ddl-auto=update
-- auto-adds all of this on a running app; this script covers a populated
-- production DB and documents the schema. Matches the db/migration/*.sql
-- manual convention (not auto-applied by Flyway).

-- 1. Offer becomes a quote the buyer can actually check out.
ALTER TABLE buy_request_offers
    ADD COLUMN price_unit     VARCHAR(20)   NULL,
    -- ကြက်ခြံ၏နေရပ်လိပ်စာ အတိအကျ
    ADD COLUMN farm_address   VARCHAR(500)  NULL,
    -- ပျမ်းမျှပိဿာ
    ADD COLUMN average_weight DECIMAL(10,2) NULL,
    ADD COLUMN weight_unit    VARCHAR(10)   NULL;

-- Legacy offers: the form has only ever quoted per viss, so that is the
-- correct interpretation of their existing offered_price.
UPDATE buy_request_offers SET price_unit  = 'PER_VISS' WHERE price_unit  IS NULL;
UPDATE buy_request_offers SET weight_unit = 'VISS'     WHERE weight_unit IS NULL;

-- 2. An order can now come from an accepted offer instead of a sell post.
--    sales_post_id therefore has to become nullable; exactly-one-of the two is
--    enforced in MarketplaceOrderServiceImpl.requireExactlyOneSource(), since
--    no portable column constraint expresses that.
ALTER TABLE marketplace_orders
    MODIFY COLUMN sales_post_id BIGINT NULL,
    ADD COLUMN buy_request_offer_id BIGINT NULL,
    ADD KEY idx_mo_offer (buy_request_offer_id),
    ADD CONSTRAINT fk_mo_offer FOREIGN KEY (buy_request_offer_id) REFERENCES buy_request_offers (id);

-- Legacy offers predating the quote fields cannot be checked out: a per-viss
-- price with no average weight has no computable total, so
-- MarketplacePricing.computeTotal refuses them and the buyer's Accept button
-- is disabled. submitOffer now requires price + quantity + average weight, so
-- this only affects rows created before that rule. Review them and ask the
-- farmers to re-quote:
--   SELECT o.id, o.buy_request_id, o.farmer_id, o.offered_price, o.offered_quantity
--     FROM buy_request_offers o
--    WHERE o.status = 'PENDING'
--      AND (o.average_weight IS NULL OR o.average_weight <= 0
--           OR o.offered_price IS NULL OR o.offered_quantity IS NULL);
