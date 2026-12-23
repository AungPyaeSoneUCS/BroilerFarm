-- ============================================================================
-- Manual migration (run once): multi-license structure, farm allocation,
-- license history, renewal and capacity-change requests.
--
-- Hibernate ddl-auto=update auto-creates these on a running app; this script
-- covers a populated production DB and documents the schema. Matches the
-- db/migration/*.sql manual convention (not auto-applied by Flyway).
--
-- Destination: src/main/resources/db/migration/license_management.sql
--
-- ORDER MATTERS: licenses -> farms columns -> batches column -> history
-- -> requests. Run top to bottom in one transaction if your MySQL supports
-- transactional DDL; otherwise take a backup first, because step 3 backfills
-- existing rows.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. LICENSES  (မွေးမြူရေး လိုင်စင်)
--
-- Farmer (1) -> License (Many). A farmer may hold a Yangon license for 2,000
-- birds and a Bago license for 1,500 at the same time; they are independent
-- documents with their own expiry dates, not a single quota split by region.
--
-- capacity is the CURRENT approved ceiling. It is deliberately NOT edited by a
-- renewal: renewing extends expiry_date only. Raising it requires an approved
-- row in license_capacity_change_requests. See the note on that table.
--
-- status is a STORED convenience, not the source of truth. A row can read
-- ACTIVE while expiry_date is already in the past (the nightly job has not run
-- yet, or the app was down). Every guard in the Java layer recomputes the
-- effective status from expiry_date against the current date -- see
-- LicenseGuard.effectiveStatus(). Storing it anyway is worth it for admin list
-- filtering and for indexed queries; treating it as authoritative is not.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS licenses (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    farmer_id         BIGINT       NOT NULL,
    license_no        VARCHAR(80)  NOT NULL,
    region            VARCHAR(100) NOT NULL,
    capacity          INT          NOT NULL,
    issue_date        DATE         NOT NULL,
    expiry_date       DATE         NOT NULL,
    document_url      VARCHAR(500) NULL,
    status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING_VERIFICATION',
    verified_at       DATETIME     NULL,
    verified_by       BIGINT       NULL,
    rejection_reason  VARCHAR(500) NULL,
    version_no        INT          NOT NULL DEFAULT 1,
    created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME     NULL,
    PRIMARY KEY (id),
    -- A licence number is issued once by the authority. Two farmers claiming
    -- the same number is either a typo or fraud; the DB refuses both.
    UNIQUE KEY uk_licenses_license_no (license_no),
    KEY idx_licenses_farmer (farmer_id),
    KEY idx_licenses_status_expiry (status, expiry_date),
    CONSTRAINT fk_licenses_farmer FOREIGN KEY (farmer_id) REFERENCES users (id),
    CONSTRAINT fk_licenses_verifier FOREIGN KEY (verified_by) REFERENCES users (id),
    CONSTRAINT ck_licenses_capacity CHECK (capacity > 0),
    CONSTRAINT ck_licenses_dates CHECK (expiry_date > issue_date)
) ENGINE = InnoDB;


-- ---------------------------------------------------------------------------
-- 2. FARMS: license link + location + capacity
--
-- License (1) -> Farm (Many).
--
-- farm_capacity is separate from the existing initial_chicken_count: capacity
-- is the ALLOCATION against the licence (what the farm is permitted to hold),
-- while initial_chicken_count is what the farmer actually intends to place in
-- the next batch. Conflating them would mean a farmer who runs 800 birds in a
-- 1,000-capacity shed silently frees 200 birds of licence headroom, and the
-- sum-check below would let them register a farm they have no licensed room
-- for.
--
-- license_id is nullable ONLY to let this migration run against existing data.
-- Make it NOT NULL after backfilling (step 2b) -- a farm with no licence is
-- exactly the state the whole feature exists to prevent.
-- ---------------------------------------------------------------------------
ALTER TABLE farms
    ADD COLUMN license_id    BIGINT       NULL AFTER farmer_id,
    ADD COLUMN region        VARCHAR(100) NULL AFTER farm_name,
    ADD COLUMN district      VARCHAR(100) NULL AFTER region,
    ADD COLUMN township      VARCHAR(100) NULL AFTER district,
    ADD COLUMN ward_village  VARCHAR(150) NULL AFTER township,
    ADD COLUMN address       VARCHAR(300) NULL AFTER ward_village,
    ADD COLUMN farm_capacity INT          NULL AFTER address,
    ADD KEY idx_farms_license (license_id),
    ADD CONSTRAINT fk_farms_license FOREIGN KEY (license_id) REFERENCES licenses (id);

-- 2b. BACKFILL, for an existing database only.
--     Existing farms predate licences and would otherwise be unusable: every
--     guard would reject them for having no licence. Give each farmer one
--     synthetic licence sized to their current total allocation, marked
--     PENDING_VERIFICATION so an admin must review it rather than it silently
--     becoming a permanent approved fiction.
--
--     Review the generated rows before making license_id NOT NULL.
--
-- INSERT INTO licenses (farmer_id, license_no, region, capacity, issue_date,
--                       expiry_date, status, version_no)
-- SELECT f.farmer_id,
--        CONCAT('LEGACY-', f.farmer_id),
--        'UNKNOWN',
--        GREATEST(COALESCE(SUM(f.initial_chicken_count), 0), 1),
--        CURDATE(),
--        DATE_ADD(CURDATE(), INTERVAL 1 YEAR),
--        'PENDING_VERIFICATION',
--        1
-- FROM farms f
-- WHERE f.license_id IS NULL
-- GROUP BY f.farmer_id;
--
-- UPDATE farms f
--   JOIN licenses l ON l.license_no = CONCAT('LEGACY-', f.farmer_id)
--    SET f.license_id    = l.id,
--        f.farm_capacity = COALESCE(f.farm_capacity, f.initial_chicken_count)
--  WHERE f.license_id IS NULL;
--
-- ALTER TABLE farms MODIFY COLUMN license_id BIGINT NOT NULL;


-- ---------------------------------------------------------------------------
-- 3. BATCHES: which licence the run was started under
--
-- A SNAPSHOT, written once when the batch starts and never updated. This is
-- what makes the sell-after-expiry exception auditable: it answers "was this
-- flock legally placed?" with the licence state at placement time, rather than
-- with today's state, which is a different question.
--
-- Note the guard does NOT read this column to decide whether selling is
-- allowed -- see LicenseGuard's javadoc for why that check is deliberately
-- absent from the sell path entirely. It exists for the audit trail and for
-- admin reporting.
-- ---------------------------------------------------------------------------
ALTER TABLE batches
    ADD COLUMN license_id BIGINT NULL AFTER farm_id,
    ADD KEY idx_batches_license (license_id),
    ADD CONSTRAINT fk_batches_license FOREIGN KEY (license_id) REFERENCES licenses (id);


-- ---------------------------------------------------------------------------
-- 4. LICENSE HISTORY  (လိုင်စင် မှတ်တမ်း)
--
-- APPEND-ONLY. Nothing in the application updates or deletes these rows.
--
-- The licences table holds current state; this holds every state it has ever
-- had. Without it a renewal overwrites expiry_date and the question "what
-- capacity was this farmer licensed for last March?" becomes unanswerable --
-- which matters precisely when it is asked, i.e. during a dispute or an audit
-- of whether a batch was legally placed.
--
-- capacity and expiry_date are copied in full rather than stored as deltas:
-- a row must be readable on its own, years later, without replaying every
-- earlier row.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS license_history (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    license_id     BIGINT       NOT NULL,
    version_no     INT          NOT NULL,
    action         VARCHAR(40)  NOT NULL,
    capacity       INT          NOT NULL,
    issue_date     DATE         NOT NULL,
    expiry_date    DATE         NOT NULL,
    status         VARCHAR(20)  NOT NULL,
    document_url   VARCHAR(500) NULL,
    note           VARCHAR(500) NULL,
    performed_by   BIGINT       NULL,
    performed_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_license_history_version (license_id, version_no),
    KEY idx_license_history_license (license_id),
    CONSTRAINT fk_license_history_license FOREIGN KEY (license_id) REFERENCES licenses (id),
    CONSTRAINT fk_license_history_user FOREIGN KEY (performed_by) REFERENCES users (id)
) ENGINE = InnoDB;


-- ---------------------------------------------------------------------------
-- 5. RENEWAL REQUESTS  (သက်တမ်းတိုး လျှောက်လွှာ)
--
-- Extends expiry_date. Carries NO capacity field, and that absence is the
-- business rule made structural: capacity cannot ride along on a renewal, so
-- there is nowhere to put it even by mistake. A farmer wanting both files two
-- requests; the history then records action = 'RENEWAL_AND_CAPACITY_CHANGE'
-- only when both were approved.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS license_renewal_requests (
    id                  BIGINT       NOT NULL AUTO_INCREMENT,
    license_id          BIGINT       NOT NULL,
    farmer_id           BIGINT       NOT NULL,
    requested_expiry    DATE         NOT NULL,
    document_url        VARCHAR(500) NULL,
    status              VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    farmer_note         VARCHAR(500) NULL,
    admin_note          VARCHAR(500) NULL,
    reviewed_by         BIGINT       NULL,
    reviewed_at         DATETIME     NULL,
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_renewal_license (license_id),
    KEY idx_renewal_status (status),
    CONSTRAINT fk_renewal_license FOREIGN KEY (license_id) REFERENCES licenses (id),
    CONSTRAINT fk_renewal_farmer FOREIGN KEY (farmer_id) REFERENCES users (id),
    CONSTRAINT fk_renewal_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id)
) ENGINE = InnoDB;


-- ---------------------------------------------------------------------------
-- 6. CAPACITY CHANGE REQUESTS  (ကန့်သတ်ချက် ပြင်ဆင် လျှောက်လွှာ)
--
-- current_capacity is copied at request time, not read live at approval time.
-- An admin approving "2,000 -> 3,000" three weeks later must be told if the
-- licence has moved to 2,500 since, rather than silently applying a stale
-- delta -- LicenseService re-checks this on approval and rejects the mismatch.
--
-- A DECREASE is allowed but must not strand existing farms: the service
-- refuses to lower capacity below the sum of the licence's current farm
-- allocations. Otherwise a farmer could end up licensed for less than they
-- already hold, with no legal way back into compliance.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS license_capacity_change_requests (
    id                  BIGINT       NOT NULL AUTO_INCREMENT,
    license_id          BIGINT       NOT NULL,
    farmer_id           BIGINT       NOT NULL,
    current_capacity    INT          NOT NULL,
    requested_capacity  INT          NOT NULL,
    reason              VARCHAR(500) NULL,
    document_url        VARCHAR(500) NULL,
    status              VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    admin_note          VARCHAR(500) NULL,
    reviewed_by         BIGINT       NULL,
    reviewed_at         DATETIME     NULL,
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_capacity_license (license_id),
    KEY idx_capacity_status (status),
    CONSTRAINT fk_capacity_license FOREIGN KEY (license_id) REFERENCES licenses (id),
    CONSTRAINT fk_capacity_farmer FOREIGN KEY (farmer_id) REFERENCES users (id),
    CONSTRAINT fk_capacity_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id),
    CONSTRAINT ck_capacity_requested CHECK (requested_capacity > 0)
) ENGINE = InnoDB;


-- ---------------------------------------------------------------------------
-- 7. Seed history for licences created by the backfill above.
--     Every licence must have a version 1 history row, or the history view
--     starts mid-story.
-- ---------------------------------------------------------------------------
-- INSERT INTO license_history (license_id, version_no, action, capacity,
--                              issue_date, expiry_date, status, note)
-- SELECT l.id, 1, 'ORIGINAL', l.capacity, l.issue_date, l.expiry_date, l.status,
--        'Created by license_management.sql backfill'
-- FROM licenses l
-- WHERE NOT EXISTS (SELECT 1 FROM license_history h WHERE h.license_id = l.id);
