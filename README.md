<div align="center">

# 🐔 Broiler Farming System — v1.1

**Modern, responsive farm management & marketplace platform (Next.js remake).**

Next.js 15 · TypeScript · Tailwind CSS · Prisma · MySQL · JWT

</div>

---

## Version 1.1 (Current)

**v1.1** is the new Next.js (App Router) remake of the original Java Spring Boot system. It is designed to be **mobile/tablet/desktop responsive** with the same core business domains.

| Version | Status | Location |
|---|---|---|
| **v1.1 (Next.js)** | ✅ Active development | [`/nextjs`](./nextjs) |
| v1.0 (Java Spring Boot) | Backup/reference | root Java project (`src/`, `pom.xml`, `boiler_db_full.sql`) |

> **Deployment choice:** long-lived Node (web + worker + realtime). Full Prisma schema mapped to all 50 tables of `boiler_db_full.sql` (MySQL 8.0.46, `utf8mb4`). The original Java code is kept as backup/reference while v1.1 reaches full feature parity.

## What v1.1 Includes

### Implemented foundation (runnable)
- ✅ Full Prisma schema for **50 tables / 27 enums / 69 FKs** from `boiler_db_full.sql` (`bit(1)`, `decimal`, `datetime(6)`, exact column/FK parity)
- ✅ Modern responsive landing page (mobile-first)
- ✅ Register / Login / Logout flow with exact `AuthResponse` JSON contract
- ✅ JWT auth (`jose`) + role-specific HTTP-only cookies (`admin_auth_token`, `farmer_auth_token`, `guest_auth_token`), Bearer-only API auth, DB re-resolve
- ✅ Role dashboard shells (Farmer / Guest / Admin) + middleware route protection
- ✅ Core parity utilities: Myanmar numerals, Burmese phone/password rules, profanity filter, `ApiError {timestamp,status,error,message}` wrapper
- ✅ Long-lived Node worker / realtime / secured cron design + Dockerfile

### Same-feature domain roadmap (porting from Java backup)
- [ ] Farm & batch management (full CRUD/lifecycle)
- [ ] Daily logs, inventory, expenses
- [ ] Medicine schedules, alarms, medication tasks
- [ ] Estimation, variance, profit, vouchers/reports
- [ ] Marketplace (sales posts, buy requests, offers, orders, multi-slip payments)
- [ ] Licenses (submit/review/renew/capacity/history)
- [ ] Payments/premium/config
- [ ] Chat (P2P/group), notifications, push/SMS
- [ ] Admin management, analytics, moderation, PDF reports
- [ ] Myanmar numeral/phone/password/profanity parity utilities
- [ ] Cron/worker jobs (rollover, sweeps, expiry)

## Tech Stack (v1.1)

```text
Framework    Next.js (App Router) + React 19
Language     TypeScript (strict)
UI           Tailwind CSS (responsive/mobile-first)
DB/ORM       Prisma + MySQL 8
Auth         JWT (jose) + bcryptjs + HTTP-only cookies
Validation   Zod
Legacy       Java 21 / Spring Boot 4.1 (backup)
```

## Quick Start (v1.1)

### Prerequisites
- Node.js 20+
- MySQL 8+ (existing `boiler_db` can be reused)

### Run
```powershell
cd nextjs
npm install
Copy-Item .env.example .env
# edit .env (DATABASE_URL, JWT_SECRET)
npx prisma generate
npm run dev
```

Open: **http://localhost:8083**

## Project Structure

```text
broiler-farming-system/
├─ nextjs/                     # v1.1 Next.js app (active)
│  ├─ src/app/                 # App Router pages + API routes
│  │  ├─ (public)/             # landing/login/register
│  │  ├─ farmer/dashboard/     # farmer shell
│  │  ├─ guest/dashboard/      # guest shell
│  │  ├─ admin/dashboard/      # admin shell
│  │  └─ api/v1/auth/          # auth API routes
│  ├─ src/server/              # auth/db/services
│  ├─ src/lib/                 # env/validation/http helpers
│  ├─ prisma/schema.prisma     # MySQL schema mapping
│  └─ README.md
├─ src/                        # v1.0 Java Spring Boot (backup)
├─ pom.xml                     # Java backup build
├─ change.md                   # Migration plan
├─ ABOUT_PROJECT.md            # Project overview
└─ How To Run.md               # Run guide
```

## Database

v1.1 uses the same MySQL database design (`boiler_db`) and keeps table/column compatibility for core entities.

Main domains: users, farms, batches, daily logs, medicine/tasks, estimation/profit, marketplace/orders, licenses, payments, notifications/chat, admin/moderation.

See [`ABOUT_PROJECT.md`](./ABOUT_PROJECT.md) and [`change.md`](./change.md) for details.

## Auth / API Contract

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout?area=admin|farmer|guest`
- Bearer JWT for API + role-specific HTTP-only cookies for web areas.
- Error shape:

```json
{ "timestamp": "...", "status": 400, "error": "Bad Request", "message": "..." }
```

## 📚 Documentation

| Document | Description |
|---|---|
| [🚀 Run With Next JS.md](./Run%20With%20Next%20JS.md) | Run the v1.1 Next.js app (recommended) |
| [🗄️ Database.md](./Database.md) | MySQL schema, tables, relationships, enums |
| [📖 ABOUT_PROJECT.md](./ABOUT_PROJECT.md) | Full project/domain explanation & architecture |
| [🧭 change.md](./change.md) | Spring Boot -> Next.js migration plan & progress |
| [🛠️ How To Run.md](./How%20To%20Run.md) | Legacy Java (v1.0 backup) run guide |
| [nextjs/README.md](./nextjs/README.md) | App-local Next.js notes |

---
<div align="center">

**v1.1 Next.js** · Java backup retained · Mobile responsive · Long-lived Node · Same core features roadmap

[Run Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About](./ABOUT_PROJECT.md) · [Migration](./change.md)

</div>
