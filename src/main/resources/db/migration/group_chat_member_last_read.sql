-- Manual migration (run once): per-member "last read" timestamp for the
-- shared group chat, backing the Viber/Telegram-style unread-count badge on
-- the farmer sidebar's "Group Chat" nav item. Hibernate ddl-auto=update
-- auto-adds this nullable column on a running app; this script covers a
-- populated production DB and documents the schema. Matches the
-- db/migration/*.sql manual convention (not auto-applied by Flyway).
--
-- Backfilled to NOW() rather than left NULL: GroupChatServiceImpl treats a
-- NULL lastReadAt as "never read" (every message ever sent counts as
-- unread), so leaving it NULL for every existing member would have dumped
-- the entire message history onto everyone's badge the moment this shipped.

ALTER TABLE group_chat_members
    ADD COLUMN last_read_at DATETIME NULL;

UPDATE group_chat_members
   SET last_read_at = CURRENT_TIMESTAMP
 WHERE last_read_at IS NULL;
