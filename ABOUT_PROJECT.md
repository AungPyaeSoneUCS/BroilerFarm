# About the Broiler Farming System

## Project summary

**Broiler Farming System** is a web-based management platform for broiler poultry businesses. It is designed to connect the main actors in the broiler workflow:

- **Farmers** who run farms and batches
- **Guests/Buyers** who browse and purchase through the marketplace
- **Admins** who verify, configure, moderate, and monitor the platform

The project combines operational farm tools (batch tracking, daily logs, medicine, estimation, profit) with business workflows (marketplace orders, licenses, payments) and platform controls (notifications, chat, moderation, reports).

## Problem this system solves

Broiler farming involves daily operational records, medication schedules, cost tracking, license compliance, and selling/buying coordination. This system centralizes those activities so users can:

- track farm and batch progress in one place,
- record operational data consistently,
- estimate and review costs/profit,
- manage marketplace demand/supply,
- handle license and payment verification,
- communicate and receive notifications,
- give admins visibility and control.

## Core modules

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
- P2P and group chat (WebSocket/STOMP).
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

## Architecture at a glance

```text
Browser (JSP/Thymeleaf + static JS/CSS)
        |
        |  HTTP (pages + /api/v1/** JSON)
        |  WebSocket/STOMP (/ws)
        v
Spring Boot Application
  ├─ Controllers (REST + view)
  ├─ Security (JWT + role cookies + guards)
  ├─ Services (business rules/transactions)
  ├─ Repositories (JPA)
  ├─ Scheduling (cron/watchdog/startup catch-up)
  └─ Integrations (SMS, PDF, file storage)
        |
        v
MySQL (boiler_db) + local uploads/
```

## Data model summary

The data model is centered around **users**, **farms**, and **batches**:

- A **farmer user** owns one or more **farms**.
- A **farm** runs one or more **batches** over time.
- A **batch** contains operational records (daily logs, inventory, expenses, alarms/tasks, payments).
- A **license** is linked to farms and snapshotted to batches for audit.
- Marketplace entities connect **sales posts / buy requests / offers / orders / payment slips**.
- Support entities handle **chat, notifications, feedback, warnings, appeals, reports**.

For table-level detail, see the Database Design section in [`README.md`](./README.md).

## API & security behavior

- JSON APIs are primarily under `/api/v1/**`.
- Auth uses JWT (`Authorization: Bearer <token>`).
- Web page areas also use role-specific HTTP-only cookies.
- Protected API calls return JSON errors (`401/403` etc.); protected pages redirect to the appropriate login.
- Standard API error shape:

```json
{
  "timestamp": "...",
  "status": 400,
  "error": "Bad Request",
  "message": "..."
}
```

## Operational features

- **File uploads:** stored locally in `uploads/` and served as `/uploads/**`.
- **Scheduled jobs:** daily rollover/catch-up and domain cron tasks.
- **PDF generation:** admin/user audit reports.
- **SMS:** Vonage integration (environment/profile dependent).
- **Moderation:** profanity filtering for English/Myanmar content.

## Current status

This repository contains the **current Spring Boot implementation**.  
The modernization plan to migrate this codebase to **Next.js + TypeScript (App Router)** is documented in [`change.md`](./change.md).

## Related files

- [`README.md`](./README.md) — setup, structure, and database overview
- [`change.md`](./change.md) — migration plan and architecture mapping
