-- Manual migration (run once) for the admin Breeds page: the main
-- classification is a မျိုးရင်း (breed/family name) -- ကြက်မဲ / ဉစားကြက် /
-- အလှမွေးကြက် / တိုက်ကြက်, and whatever the admin adds later. It is its own
-- table so new families can be created from the UI and appear as filter tabs
-- without a code change.
--
-- Hibernate ddl-auto=update creates the table, the column and the FK on a
-- running app; what it will NOT do is seed the four starting families or move
-- existing breeds into them, which is what the rest of this script is for.
-- Matches the db/migration/*.sql manual convention (not Flyway).

CREATE TABLE IF NOT EXISTS breed_families (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100) NOT NULL,
    display_order INT          NOT NULL DEFAULT 0,
    created_date  DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_breed_families_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The four families the system starts with. display_order fixes the
-- left-to-right order of the filter tabs; families added from the admin UI go
-- on the end.
INSERT INTO breed_families (name, display_order, created_date) VALUES
    ('ကြက်မဲ',        1, NOW(6)),
    ('ဉစားကြက်',      2, NOW(6)),
    ('အလှမွေးကြက်',   3, NOW(6)),
    ('တိုက်ကြက်',     4, NOW(6))
ON DUPLICATE KEY UPDATE display_order = VALUES(display_order);

ALTER TABLE breeds
    ADD COLUMN family_id BIGINT NULL,
    ADD CONSTRAINT fk_breeds_family
        FOREIGN KEY (family_id) REFERENCES breed_families (id);

-- ---------------------------------------------------------------------------
-- Only relevant if an earlier build of this feature reached your database.
--
-- (a) The first build modelled this as an ENUM in a `breeds.category` VARCHAR
--     column (BROILER / LAYER / DUAL_PURPOSE / NATIVE). Those were the wrong
--     groupings for this system and none maps cleanly onto the four above, so
--     drop the column rather than migrate it -- those breeds come out with no
--     family and are visible under the admin page's "မျိုးရင်း မသတ်မှတ်ရသေး"
--     tab:
--
--       ALTER TABLE breeds DROP COLUMN category;
--
-- (b) The second build had the right shape under the name "category": a
--     `breed_categories` table and a `breeds.category_id` FK. That data IS
--     worth keeping -- it is the same four families under a different name.
--     Instead of the CREATE/INSERT/ALTER above, rename it in place:
--
--       ALTER TABLE breed_categories RENAME TO breed_families;
--       ALTER TABLE breeds DROP FOREIGN KEY fk_breeds_category;
--       ALTER TABLE breeds CHANGE COLUMN category_id family_id BIGINT NULL;
--       ALTER TABLE breeds ADD CONSTRAINT fk_breeds_family
--           FOREIGN KEY (family_id) REFERENCES breed_families (id);
--       ALTER TABLE breed_families DROP INDEX uk_breed_categories_name,
--           ADD CONSTRAINT uk_breed_families_name UNIQUE (name);
-- ---------------------------------------------------------------------------

-- Existing breeds are left without a family rather than bulk-assigned.
-- `breeds` is reference data that also feeds the farmer and guest breed
-- guides, so a wrong family is a wrong fact in front of a farmer. The admin
-- page collects them under their own tab so they can be classified from the
-- UI; to review them from here:
--
--   SELECT id, name, origin FROM breeds WHERE family_id IS NULL ORDER BY name;
--
-- and to set one:
--
--   UPDATE breeds SET family_id = (SELECT id FROM breed_families WHERE name = 'ကြက်မဲ')
--    WHERE id = ?;
