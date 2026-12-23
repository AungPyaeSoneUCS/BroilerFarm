-- Manual cleanup migration (run once against an existing database).
--
-- The gamification "Level"/tier system was removed. Hibernate ddl-auto=update
-- never DROPs columns, so tier_level / tier_slot linger on the batches table
-- until dropped by hand. They are unused by the application after the Farm/
-- multi-batch redesign; this drops them. Safe to skip on a fresh schema that
-- never had them.
--
-- Matches the existing manual-SQL convention in this db/migration/ folder
-- (these scripts are not auto-applied by Flyway/Liquibase).

ALTER TABLE batches DROP COLUMN tier_level;
ALTER TABLE batches DROP COLUMN tier_slot;
