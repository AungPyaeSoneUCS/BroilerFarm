<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5a3f1b,50:b07a2a,100:d4a017&height=150&section=header&text=About%20The%20Project&fontSize=44&fontColor=ffffff&desc=Broiler%20Farming%20System%20%E2%80%A2%20Domain%2C%20Roles%2C%20Architecture&descAlignY=74&descSize=16" width="100%" alt="About" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&duration=2600&pause=900&color=D4A017&center=true&vCenter=true&width=900&lines=Farm+Operations+%2B+Marketplace+%2B+Admin+Control;Legacy-Exact+UI+ported+to+Next.js+root+app;Built+for+Farmers%2C+Guests%2C+and+Admins" alt="typing" />

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/🏠_Home-134e2a?style=for-the-badge" alt="Home" /></a>
  <a href="./Run%20With%20Next%20JS.md"><img src="https://img.shields.io/badge/🚀_Run_Next.js-1f7a45?style=for-the-badge" alt="Run" /></a>
  <a href="./Database.md"><img src="https://img.shields.io/badge/🗄️_Database-0b5c8a?style=for-the-badge" alt="Database" /></a>
  <a href="./ABOUT_PROJECT.md"><img src="https://img.shields.io/badge/📘_About-8a5a1f?style=for-the-badge" alt="About" /></a>
</p>

</div>

> **Docs navbar:** [Home](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

## Project summary

**Broiler Farming System** is a web platform for broiler farm operations and poultry marketplace workflows. It supports farm/batch tracking, daily logs, medicine scheduling, cost/profit estimation, licenses/payments, marketplace orders, notifications, and admin management.

The current active codebase is a **root-level Next.js remake** that preserves the original UI design (same layout, fonts, colors, CSS/JS behavior, and Burmese text) while moving the backend/runtime to Next.js + Prisma + MySQL.

## User roles

| Role | What they do |
|---|---|
| Farmer | Manage farms/batches, daily logs, inventory/expenses, estimates, sales posts, orders, licenses/payments, profile |
| Guest | Browse marketplace/content, buy/request products, track orders, profile/feedback |
| Admin | Manage users/content/catalog/config/payments/licenses/reports/logs and operational settings |

## Core feature areas

- **Farm operations**: farms, batches, daily logs, inventory, expenses, mortality/weight tracking.
- **Health/medicine**: medicine schedules, task logs, reminders/notifications.
- **Finance/estimation**: estimation settings, cost/profit/voucher calculations.
- **Marketplace**: sales posts, buy requests, orders, payment slips.
- **Licensing/payments**: farm license flow, payment channels/transactions, premium/post-fee config.
- **Communication**: notifications, feedback, chat/group-chat related modules.
- **Admin control**: dashboard, user management, content library, reports/logs, settings.

## Technology (active)

| Area | Stack |
|---|---|
| App framework | Next.js 15 (App Router) |
| UI runtime | React 19 |
| Language | TypeScript (strict) |
| UI assets | Legacy CSS/JS/Bootstrap/fonts copied verbatim for exact look |
| DB | MySQL 8 (`boiler_db`) |
| ORM | Prisma |
| Auth | JWT (`jose`) + bcryptjs + area cookies + Bearer |
| Server utilities | Zod, legacy DTO/HTTP mappers, moderation/password/phone helpers |

## Architecture (current)

```mermaid
flowchart LR
  U[User Browser\nLegacy UI + JS] --> N[Next.js App Router\nPages + API Routes]
  N --> M[src/middleware.ts\npage-area guard]
  N --> A[src/app/api/v1/*\nlegacy-compatible endpoints]
  A --> S[src/server/services + api helpers]
  S --> P[Prisma Client]
  P --> DB[(MySQL boiler_db)]
  N --> PUB[public/* legacy assets]
  W[scripts/worker.ts] --> P
  R[scripts/realtime.ts] --> U
```

## Project structure (high level)

```text
src/app/        -> routes (home/site/auth/dashboard/voucher/api)
src/components/ -> legacy head/scripts/chrome helpers
src/server/     -> auth, prisma, api dto/http, services
public/         -> original static assets (verbatim)
prisma/         -> schema.prisma
scripts/        -> worker, realtime, converter
```

## Migration status

- ✅ Root Next.js app is active.
- ✅ Legacy UI/design ported.
- ✅ Auth + core catalog/profile/notification/feedback endpoints ported.
- 🟡 Remaining legacy business endpoints are still being ported; compatibility fallback is in place.

For details see [change.md](./change.md) and [Run With Next JS.md](./Run%20With%20Next%20JS.md).

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=rect&color=0:5a3f1b,100:d4a017&height=40&section=footer" width="100%" alt="footer" />
</div>
