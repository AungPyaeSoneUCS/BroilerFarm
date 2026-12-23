-- ============================================================
-- 1. Post Fee Packages -- replaces the single duration/fee scalar pair
--    with a real table so farmers can choose between multiple packages
--    (e.g. "6 Months" vs "1 Year"), same pattern as premium_fee_tiers.
-- ============================================================
CREATE TABLE post_fee_packages (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    package_name      VARCHAR(100) NOT NULL,   -- e.g. "6 Months", "1 Year"
    duration_months   INT NOT NULL,
    fee_amount        DECIMAL(12,2) NOT NULL,
    is_active         TINYINT(1) NOT NULL DEFAULT 1,
    display_order     INT NOT NULL DEFAULT 0,
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- payment_transactions needs to remember which package's duration applied
-- at submission time (fee amount already has a home: the existing `amount`
-- column). Snapshotted for the same reason payment_method/payment_phone_number
-- are snapshots -- if an admin edits/deletes a package later, past requests
-- must keep showing what was actually agreed to at submission time.
ALTER TABLE payment_transactions
    ADD COLUMN posting_extension_duration_months INT NULL AFTER payment_phone_number;

-- ============================================================
-- 2. System Logs -- REMOVED. The system_logs table and its "User" column
--    enhancement that used to live here were dropped along with the whole
--    System Logs admin page; see remove_system_logs_feature.sql.
-- ============================================================
-- ============================================================
-- 1. Premium Fee Tiers -- replaces the old single text-blob config
--    (batch_registration_fee_tiers) with real rows so the admin UI
--    can list/edit/delete individual tiers, not just re-paste a blob.
-- ============================================================
CREATE TABLE premium_fee_tiers (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    min_chicken_count  INT NOT NULL,
    max_chicken_count  INT NOT NULL,
    fee_amount         DECIMAL(12,2) NOT NULL,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_tier_range CHECK (max_chicken_count >= min_chicken_count)
);

-- One-time backfill from your existing batch_registration_fee_tiers config
-- value, if you already saved one via the old textarea. Skip this if you
-- haven't saved anything yet -- the admin UI's bulk-import will do the same
-- job going forward.
-- INSERT INTO premium_fee_tiers (min_chicken_count, max_chicken_count, fee_amount) VALUES
--   (0, 500, 15000),
--   (501, 1000, 25000),
--   (1001, 5000, 40000);

-- ============================================================
-- 2. Payment Channels -- admin-managed list of (method name, phone number)
--    pairs. Drives the radio buttons on the farmer's payment request page.
-- ============================================================
CREATE TABLE payment_channels (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    method_name    VARCHAR(50) NOT NULL,   -- e.g. "WaveMoney", "KPay"
    phone_number   VARCHAR(30) NOT NULL,
    is_active      TINYINT(1) NOT NULL DEFAULT 1,   -- inactive channels are
                                                      -- hidden from the farmer's
                                                      -- radio buttons but kept
                                                      -- for history/audit
    display_order  INT NOT NULL DEFAULT 0,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_payment_channel_method_name UNIQUE (method_name)
);

-- ============================================================
-- 3. payment_transactions changes
--    - payment_method: previously stored an enum name (KPAY, WAVE_PAY...);
--      now stores a plain snapshot of whichever payment_channels.method_name
--      the farmer picked at submission time. Kept as a snapshot (not a
--      foreign key) deliberately -- if an admin later renames or deletes a
--      channel, past transactions should still show what the farmer saw
--      *at the time*, not silently change or break.
--    - payment_phone_number: same idea -- snapshot of the phone number
--      that was displayed to the farmer for the channel they picked.
--    Run this only if you already applied the previous migration that
--    added the old enum-backed payment_method column. If you haven't run
--    any payment_transactions migration yet, just run the ADD COLUMN lines
--    (skip the MODIFY) since the column won't exist yet.
-- ============================================================
ALTER TABLE payment_transactions
    MODIFY COLUMN payment_method VARCHAR(50) NULL;

ALTER TABLE payment_transactions
    ADD COLUMN payment_phone_number VARCHAR(30) NULL AFTER payment_method;

-- If you never ran the earlier migration at all, use this instead of the
-- two statements above:
-- ALTER TABLE payment_transactions
--     ADD COLUMN payment_method VARCHAR(50) NULL AFTER payment_type,
--     ADD COLUMN payment_phone_number VARCHAR(30) NULL AFTER payment_method,
--     ADD COLUMN rejection_reason VARCHAR(500) NULL AFTER reviewed_at;
ALTER TABLE payment_transactions MODIFY COLUMN batch_id BIGINT NULL;
-- ============================================================================
-- Estimation module pricing tables
-- Matches the live schema (see query_table.txt) as of this migration.
-- ============================================================================

-- Singleton row (id = 1) holding admin-set fixed prices PER BAG for each
-- feed type, plus the benchmark batch size and bags-needed-per-1000 rates
-- used to convert a farmer's chick count into bags needed.
CREATE TABLE estimation_base_config (
    id                                BIGINT NOT NULL,
    chick_feed_price_per_bag          DECIMAL(10,2),
    grower_feed_price_per_bag         DECIMAL(10,2),
    broiler_layer_feed_price_per_bag  DECIMAL(10,2),
    price_per_chick                   DECIMAL(10,2),
    benchmark_batch_size              BIGINT,
    chick_feed_bags_per_1000          DECIMAL(10,4),
    grower_feed_bags_per_1000         DECIMAL(10,4),
    broiler_layer_feed_bags_per_1000  DECIMAL(10,4),
    updated_at                        DATETIME(6) NOT NULL,
    updated_by_admin_id               BIGINT,
    PRIMARY KEY (id)
);

-- Admin-managed medicine baseline. price_per_unit is the authoritative,
-- fixed price used dynamically at calculation time.
CREATE TABLE estimation_medicine_config (
    id                     BIGINT NOT NULL AUTO_INCREMENT,
    medicine_name          VARCHAR(150) NOT NULL,
    price_per_unit         DECIMAL(10,2) NOT NULL,
    unit                   VARCHAR(30),
    admin_baseline_volume  DECIMAL(10,4),
    volume_per_bottle      DECIMAL(10,4),
    updated_at             DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_medicine_name (medicine_name)
);

-- One row per batch: the farmer's confirmed per-bag feed prices at the
-- moment they lock in an estimate for that batch.
CREATE TABLE estimation_batch_feed_price (
    id                            BIGINT NOT NULL AUTO_INCREMENT,
    chick_feed_price_per_bag      DECIMAL(10,2) NOT NULL,
    finisher_feed_price_per_bag   DECIMAL(10,2) NOT NULL,
    grower_feed_price_per_bag     DECIMAL(10,2) NOT NULL,
    updated_at                    DATETIME(6) NOT NULL,
    batch_id                      BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_batch_feed_price_batch (batch_id),
    CONSTRAINT fk_batch_feed_price_batch FOREIGN KEY (batch_id) REFERENCES batches(id)
);

-- One row per (batch, medicine): the farmer's confirmed per-bottle
-- medicine prices at the moment they lock in an estimate for that batch.
CREATE TABLE estimation_batch_medicine_price (
    id                        BIGINT NOT NULL AUTO_INCREMENT,
    retail_price_per_bottle   DECIMAL(10,2) NOT NULL,
    updated_at                DATETIME(6) NOT NULL,
    batch_id                  BIGINT NOT NULL,
    medicine_config_id        BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_batch_medicine (batch_id, medicine_config_id),
    CONSTRAINT fk_batch_med_price_batch FOREIGN KEY (batch_id) REFERENCES batches(id),
    CONSTRAINT fk_batch_med_price_medicine FOREIGN KEY (medicine_config_id) REFERENCES estimation_medicine_config(id)
);

-- Seed the singleton base config row so the admin UI always has a row to update.
INSERT INTO estimation_base_config (id, updated_at) VALUES (1, NOW(6));
-- V2__estimation_config_benchmark_scaling.sql
-- Adds the "standard benchmark batch size" divisor to the base config, and
-- reshapes the medicine config from a per-bird dosage into a
-- baseline-volume-per-benchmark-batch model that the farmer calculator
-- scales by their actual chick count.

ALTER TABLE estimation_base_config
    ADD COLUMN benchmark_batch_size BIGINT DEFAULT 1000;

-- Rename dosage_per_bird -> volume_per_bottle (same column, new meaning:
-- how much volume one bottle/pack contains) and add the new baseline field
-- (how much volume the admin has benchmarked for `benchmark_batch_size` birds).
ALTER TABLE estimation_medicine_config
    CHANGE COLUMN dosage_per_bird volume_per_bottle DECIMAL(10,4),
    ADD COLUMN admin_baseline_volume DECIMAL(10,4);
-- ============================================================================
-- V2__marketplace_approval_and_post_fee_removal.sql
--
-- Implements:
--   1) Admin-approval workflow for sales_posts / buy_requests (replaces the
--      old pay-to-post / posting-extension gate).
--   2) Adds sales_posts.quantity (buy_requests already has one).
--
-- Deliberately does NOT drop post_fee_packages, premium_fee_tiers, or any
-- payment_transactions rows -- existing payment history must stay intact
-- for audit/report purposes even though new posts no longer require a fee.
-- Existing rows are defaulted to APPROVED so nothing already-public
-- disappears from the marketplace the moment this migration runs.
-- ============================================================================

ALTER TABLE sales_posts
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'APPROVED' AFTER photo_url,
    ADD COLUMN rejection_reason VARCHAR(500) NULL AFTER status,
    ADD COLUMN reviewed_by_admin_id BIGINT NULL AFTER rejection_reason,
    ADD COLUMN reviewed_at DATETIME NULL AFTER reviewed_by_admin_id,
    ADD COLUMN quantity INT NULL AFTER price,
    ADD CONSTRAINT fk_sales_posts_reviewed_by_admin
        FOREIGN KEY (reviewed_by_admin_id) REFERENCES users (id);

ALTER TABLE buy_requests
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'APPROVED' AFTER photo_url,
    ADD COLUMN rejection_reason VARCHAR(500) NULL AFTER status,
    ADD COLUMN reviewed_by_admin_id BIGINT NULL AFTER rejection_reason,
    ADD COLUMN reviewed_at DATETIME NULL AFTER reviewed_by_admin_id,
    ADD CONSTRAINT fk_buy_requests_reviewed_by_admin
        FOREIGN KEY (reviewed_by_admin_id) REFERENCES users (id);

-- Any future INSERT that doesn't explicitly set status lands here (new
-- application code always sets PENDING explicitly, but this keeps the
-- column honest for any other write path, e.g. manual data fixes).
ALTER TABLE sales_posts ALTER COLUMN status SET DEFAULT 'PENDING';
ALTER TABLE buy_requests ALTER COLUMN status SET DEFAULT 'PENDING';

CREATE INDEX idx_sales_posts_status ON sales_posts (status);
CREATE INDEX idx_buy_requests_status ON buy_requests (status);
-- V3__estimation_batch_medicine_price.sql
-- Stores the farmer's manually-entered retail price per medicine, saved
-- against a specific batch, so the estimate calculator remembers it between
-- visits instead of it being a throwaway in-memory value.
--
-- NOTE: verify this version number doesn't collide with anything else in
-- your migrations folder -- an earlier "V3__drop_medicine_price_per_unit.sql"
-- was discussed and then explicitly reverted/never shipped. If some other
-- V3 already ran against your DB, renumber this file to V4 before applying.

CREATE TABLE estimation_batch_medicine_price (
    id                       BIGINT AUTO_INCREMENT PRIMARY KEY,
    batch_id                 BIGINT NOT NULL,
    medicine_config_id       BIGINT NOT NULL,
    retail_price_per_bottle  DECIMAL(10,2) NOT NULL,
    updated_at               DATETIME NOT NULL,
    CONSTRAINT fk_ebmp_batch
        FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE,
    CONSTRAINT fk_ebmp_medicine
        FOREIGN KEY (medicine_config_id) REFERENCES estimation_medicine_config(id) ON DELETE CASCADE,
    CONSTRAINT uq_ebmp_batch_medicine UNIQUE (batch_id, medicine_config_id)
);
-- V4__estimation_base_config_bag_rates.sql
-- Admin-configured "bags needed per 1,000 birds" for each feed type, used
-- by the farmer calculator as: bagsNeeded = (chickCount * bagsPer1000) / 1000

ALTER TABLE estimation_base_config
    ADD COLUMN chick_feed_bags_per_1000         DECIMAL(10,4),
    ADD COLUMN grower_feed_bags_per_1000        DECIMAL(10,4),
    ADD COLUMN broiler_layer_feed_bags_per_1000 DECIMAL(10,4);
-- V5__estimation_batch_feed_price.sql
-- One row per batch holding the farmer's entered retail price per bag for
-- each feed type. Existence of this row (paired with rows in
-- estimation_batch_medicine_price) means "this batch has already been
-- estimated" and the batch is locked from being estimated again.

CREATE TABLE estimation_batch_feed_price (
    id                           BIGINT AUTO_INCREMENT PRIMARY KEY,
    batch_id                     BIGINT NOT NULL UNIQUE,
    chick_feed_price_per_bag     DECIMAL(10,2) NOT NULL,
    grower_feed_price_per_bag    DECIMAL(10,2) NOT NULL,
    finisher_feed_price_per_bag  DECIMAL(10,2) NOT NULL,
    updated_at                   DATETIME NOT NULL,
    CONSTRAINT fk_ebfp_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE
);
-- V__add_notification_settings.sql
-- Backs the new Admin > Notification Config page: a per-NotificationType
-- on/off switch for notifications sent to Paid Farmers.

CREATE TABLE notification_settings (
    id                          BIGINT AUTO_INCREMENT PRIMARY KEY,
    notification_type           VARCHAR(40) NOT NULL,
    enabled_for_paid_farmers    BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at                  DATETIME NOT NULL,
    CONSTRAINT uq_notification_settings_type UNIQUE (notification_type)
);

-- Seed the three paid-farmer-facing types the admin page manages, all
-- enabled by default (matches the "fail open" behaviour in
-- NotificationSettingServiceImpl.isEnabledForPaidFarmers when a row is
-- missing, so this seed is a convenience, not a requirement).
INSERT INTO notification_settings (notification_type, enabled_for_paid_farmers, updated_at) VALUES
    ('BATCH_CYCLE_ENDING_SOON', TRUE, NOW()),
    ('POSTING_EXTENSION_EXPIRING_SOON', TRUE, NOW()),
    ('MEDICINE_ALARM_DUE', TRUE, NOW());
-- V__add_estimation_config.sql
-- Backs the unified estimate.jsp dashboard (Admin config + Farmer calculator
-- for Feed, Chick, Medicine). Deliberately independent of
-- system_configurations, batches, and batch_alarms.

CREATE TABLE estimation_base_config (
    id                              BIGINT PRIMARY KEY,     -- always 1, singleton row
    chick_feed_price_per_kg         DECIMAL(10,2),
    grower_feed_price_per_kg        DECIMAL(10,2),
    broiler_layer_feed_price_per_kg DECIMAL(10,2),
    price_per_chick                 DECIMAL(10,2),
    updated_at                      DATETIME NOT NULL,
    updated_by_admin_id             BIGINT NULL,
    CONSTRAINT fk_ebc_admin FOREIGN KEY (updated_by_admin_id) REFERENCES users(id)
);

-- Seed the singleton row so GET never has to lazily-create it on first read
-- in production (the service layer's getOrCreateBaseConfig() still handles
-- it defensively either way).
INSERT INTO estimation_base_config (id, updated_at) VALUES (1, NOW());

CREATE TABLE estimation_medicine_config (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    medicine_name     VARCHAR(150) NOT NULL,
    dosage_per_bird   DECIMAL(10,4),
    unit              VARCHAR(30),
    price_per_unit    DECIMAL(10,2) NOT NULL,
    updated_at        DATETIME NOT NULL,
    CONSTRAINT uq_estimation_medicine_name UNIQUE (medicine_name)
);
-- ============================================================
-- Medication & Vaccine Notification System -- schema additions
-- Reuses: batches, batch_alarms, daily_logs, users (no changes to these)
-- ============================================================

CREATE TABLE medication_task_logs (
    id                          BIGINT AUTO_INCREMENT PRIMARY KEY,
    batch_alarm_id              BIGINT NOT NULL,
    batch_id                    BIGINT NOT NULL,
    task_date                   DATE NOT NULL,
    medicine_name               VARCHAR(150) NOT NULL,
    unit                        VARCHAR(30),
    live_bird_count_at_trigger  INT NOT NULL,
    calculated_dose             DECIMAL(12,2) NOT NULL,
    status                      VARCHAR(20) NOT NULL DEFAULT 'DUE',
    due_notified_at             TIMESTAMP NULL,
    evening_notified_at         TIMESTAMP NULL,
    completed_at                TIMESTAMP NULL,
    daily_log_id                BIGINT NULL,
    created_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_medication_task_alarm_date UNIQUE (batch_alarm_id, task_date),
    CONSTRAINT fk_medication_task_alarm FOREIGN KEY (batch_alarm_id) REFERENCES batch_alarms (id),
    CONSTRAINT fk_medication_task_batch FOREIGN KEY (batch_id) REFERENCES batches (id),
    CONSTRAINT fk_medication_task_daily_log FOREIGN KEY (daily_log_id) REFERENCES daily_logs (id),
    CONSTRAINT chk_medication_task_status CHECK (status IN ('DUE', 'COMPLETED', 'OVERDUE'))
);

CREATE INDEX idx_medication_task_date_status ON medication_task_logs (task_date, status);
CREATE INDEX idx_medication_task_batch_date ON medication_task_logs (batch_id, task_date);

CREATE TABLE push_subscriptions (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id       BIGINT NOT NULL,
    endpoint      TEXT NOT NULL,
    p256dh        VARCHAR(255) NOT NULL,
    auth          VARCHAR(255) NOT NULL,
    device_label  VARCHAR(100),
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_push_subscription_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- endpoint has no fixed max length across browsers -- unique index on a
-- prefix hash instead of the raw TEXT column (MySQL can't unique-index TEXT
-- directly without a key length). Swap to a plain UNIQUE(endpoint) column
-- on Postgres, which has no such limit.
ALTER TABLE push_subscriptions ADD COLUMN endpoint_hash CHAR(64)
    GENERATED ALWAYS AS (SHA2(endpoint(768), 256)) STORED;
CREATE UNIQUE INDEX uk_push_subscriptions_endpoint_hash ON push_subscriptions (endpoint_hash);

-- Optional: two dedicated notification types instead of reusing MEDICINE_ALARM_DUE
-- for the OVERDUE case. Add to entity/enums/NotificationType.java:
--   MEDICATION_TASK_DUE,
--   MEDICATION_TASK_OVERDUE
-- Addendum: interval/frequency + mixing-note support for the medicine
-- dosage config system.
--
-- No schema change needed for the admin config itself (start_day/end_day/
-- daily_total_dosage already live as rows in system_configurations; the
-- two new fields are just two more rows per medicine with new key
-- suffixes: medicine.<NORM>.interval_days and medicine.<NORM>.note).
--
-- The one real schema change is on medication_task_logs, which snapshots
-- the note at 07:00 generation time exactly like it already does for
-- medicine_name/unit/calculated_dose.

ALTER TABLE medication_task_logs
    ADD COLUMN instruction_note TEXT NULL AFTER calculated_dose;

