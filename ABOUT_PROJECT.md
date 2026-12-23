# About the Broiler Farming System (v1.1)

> **Docs:** [README](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

## Project summary

**Broiler Farming System** is a web-based management platform for broiler poultry businesses. It connects:

- **Farmers** who run farms and batches
- **Guests/Buyers** who browse and purchase through the marketplace
- **Admins** who verify, configure, moderate, and monitor the platform

**v1.1** is the modern Next.js + TypeScript remake (responsive for mobile/tablet/desktop). The original Java Spring Boot implementation is kept as a backup/reference in the repository root.

## Problem this system solves

Broiler farming involves daily operational records, medication schedules, cost tracking, license compliance, and selling/buying coordination. This system centralizes those activities so users can:

- track farm and batch progress in one place,
- record operational data consistently,
- estimate and review costs/profit,
- manage marketplace demand/supply,
- handle license and payment verification,
- communicate and receive notifications,
- give admins visibility and control.

## Core modules (same feature set)

### 1) Public & onboarding
- Public landing and information pages (home, breeds, articles, FAQ).
- User registration/login.
- Role-aware access to farmer, guest, and admin areas.

### 2) Farm & batch management
- Farmers create farms and run batches sequentially.
- Each batch has lifecycle state (`ACTIVE`, `COMPLETED`, `CANCELLED`).
- Daily logs capture day-to-day farm activity.
- Inventory/expense/manure/offline-sale records support operational tracking.

### 3) Medicine & health workflow
- Medicine/medication schedule configuration.
- Medication task logs for batch-level treatment tracking.
- Dose/estimation support for farm operations.

### 4) Estimation, variance, and profit
- Estimation config and batch price snapshots.
- Cost and profit calculation services.
- Variance checks and reporting support.
- PDF/voucher-style outputs for records.

### 5) Marketplace
- Farmers create sales posts.
- Guests create buy requests.
- Farmers can submit offers to buy requests.
- Buyers place orders; sellers review/accept/reject.
- Multi-slip payment proof is supported for large transfer amounts.

### 6) License management
- Farmers submit farm licenses.
- Admin reviews licenses (approve/reject/resubmit flow).
- Renewal and capacity-change request flows are supported.
- License history keeps an audit trail.
- Batch creation/start enforces license/capacity rules; batch stores license snapshot for audit.

### 7) Payments & premium access
- Payment channels and fee tiers are configurable.
- Payment transactions are submitted and reviewed.
- Approved payments can unlock/affect premium-related access.
- Admin can review and manage payment records.

### 8) Communication & moderation
- P2P and group chat.
- Notifications for important events.
- Feedback tickets, warnings, and appeals.
- Profanity moderation for user-generated content.

### 9) Admin console
- Admin pages for users, posts, licenses, payments, locations, feedback, logs, and settings.
- Audit/report generation.
- System configuration and operational oversight.

## User roles

| Role | Typical capabilities |
|---|---|
| **Guest (Buyer)** | Register/login, browse marketplace/content, create buy requests, place orders, manage profile/orders |
| **Farmer** | Manage farms/batches, logs/medicine/costs, create sales posts/offers, handle orders, submit licenses/payments |
| **Admin** | Review licenses/payments, manage users/content/config, monitor logs/analytics, moderate platform activity |

## v1.1 architecture (Next.js)

```text
Responsive Web UI (mobile/tablet/desktop)
        |
        |  Next.js App Router (pages + /api/v1/* route handlers)
        v
Next.js Application (TypeScript)
  ├─ Middleware (route protection)
  ├─ Auth (JWT jose + bcrypt + role cookies)
  ├─ Services (business rules/transactions)
  ├─ Prisma ORM (MySQL)
  └─ Integrations (storage, SMS, PDF, realtime jobs) [roadmap slices]
        |
        v
MySQL (boiler_db) + uploads/storage
```

## v1.1 implementation status

- **Implemented now:** full Prisma/MySQL schema for all 50 tables (`boiler_db_full.sql`), auth (register/login/logout) with exact JSON contract, JWT+cookie session with DB re-resolve, Myanmar numeral/phone/password/profanity/error utilities, responsive UI shell + farmer/guest/admin dashboard shells, protected routes, long-lived Node worker/realtime/cron design.
- **Porting next (same features):** farms/batches/logs, medicine/tasks, estimation/profit, marketplace/orders, licenses/payments, admin/reports, chat/notifications, cron jobs, Myanmar/validation parity.

## Related files

- [`README.md`](./README.md) — v1.1 overview and quick start
- [`nextjs/README.md`](./nextjs/README.md) — run the v1.1 app
- [`How To Run.md`](./How%20To%20Run.md) — run guides
- [`change.md`](./change.md) — migration plan and mapping

