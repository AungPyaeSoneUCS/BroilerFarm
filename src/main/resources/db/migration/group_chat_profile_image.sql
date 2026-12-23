-- Group chat profile picture.
--
-- Hibernate ddl-auto=update auto-adds this nullable column on a running app;
-- this script is here for environments that apply schema changes manually (or
-- via Flyway) rather than letting ddl-auto do it.
--
-- The column holds the public "/uploads/group-chat-photos/..." URL that
-- FileStorageService.store() returns, or NULL when no admin has uploaded a
-- picture yet -- in which case both chat headers fall back to the group's
-- initials. Only an ADMIN can write it: see
-- GroupChatServiceImpl.updateSharedGroupProfile(), which checks the caller's
-- role in addition to the "/api/v1/admin/**" rule in SecurityConfig.

ALTER TABLE group_chats
    ADD COLUMN image_url VARCHAR(500) NULL;
