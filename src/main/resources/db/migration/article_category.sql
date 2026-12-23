-- Manual migration (run once) for the admin Articles page: the classification
-- is now an admin-managed အမျိုးအစား (ကြက်ရောဂါလမ်းညွှန် / အကြံပြုချက်, and
-- whatever the admin adds later) instead of the fixed KnowledgePostType enum.
-- It is its own table so new categories can be created from the UI and appear
-- as filter tabs -- on the farmer and buyer guides too -- without a code change.
--
-- Hibernate ddl-auto=update creates the table, the column and the FK on a
-- running app, and ArticleCategoryBootstrapRunner seeds the two starting
-- categories. What neither does is move existing articles into them or retire
-- the legacy post_type column, which is what the rest of this script is for.
-- Matches the db/migration/*.sql manual convention (not Flyway).

CREATE TABLE IF NOT EXISTS article_categories (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100) NOT NULL,
    display_order INT          NOT NULL DEFAULT 0,
    created_date  DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_article_categories_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The two categories the system starts with. display_order fixes the
-- left-to-right order of the filter tabs; categories added from the admin UI
-- go on the end. Idempotent, and identical to what the bootstrap runner does
-- on an empty table -- run either, not both.
INSERT INTO article_categories (name, display_order, created_date) VALUES
    ('ကြက်ရောဂါလမ်းညွှန်', 1, NOW(6)),
    ('အကြံပြုချက်',        2, NOW(6))
ON DUPLICATE KEY UPDATE display_order = VALUES(display_order);

ALTER TABLE knowledge_posts
    ADD COLUMN category_id BIGINT NULL,
    ADD CONSTRAINT fk_knowledge_posts_category
        FOREIGN KEY (category_id) REFERENCES article_categories (id);

-- ---------------------------------------------------------------------------
-- Optional backfill from the legacy post_type enum.
--
-- Left commented out on purpose. DISEASE_GUIDE -> ကြက်ရောဂါလမ်းညွှန် and
-- TIP -> အကြံပြုချက် are safe, but ARTICLE and ANNOUNCEMENT have no
-- counterpart among the two starting categories and would have to be
-- invented. Articles left without a category are not lost: the admin page
-- collects them under an "အမျိုးအစား မသတ်မှတ်ရသေး" tab so they can be
-- classified from the UI, which is where the person who knows the content is.
--
--   UPDATE knowledge_posts SET category_id =
--       (SELECT id FROM article_categories WHERE name = 'ကြက်ရောဂါလမ်းညွှန်')
--    WHERE post_type = 'DISEASE_GUIDE';
--
--   UPDATE knowledge_posts SET category_id =
--       (SELECT id FROM article_categories WHERE name = 'အကြံပြုချက်')
--    WHERE post_type = 'TIP';
--
-- To review what is still unclassified:
--
--   SELECT id, title_my, post_type FROM knowledge_posts WHERE category_id IS NULL;
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Retiring the legacy columns.
--
-- knowledge_posts.post_type is NOT NULL on databases created before categories
-- existed, and ddl-auto=update will not relax it -- so KnowledgePost keeps the
-- field and stamps every new row with 'ARTICLE' purely to satisfy the column.
-- Nothing reads it. Once every deployment has run this file, drop the field
-- from the entity and then the columns:
--
--   ALTER TABLE knowledge_posts DROP COLUMN post_type;
--   ALTER TABLE knowledge_posts DROP COLUMN status;
--
-- `status` goes the same way: every article is published on save, so the
-- draft/published toggle was a control with no second state worth choosing.
-- Do the entity change and the ALTER together -- dropping the column while the
-- entity still maps it will break every insert.
-- ---------------------------------------------------------------------------
