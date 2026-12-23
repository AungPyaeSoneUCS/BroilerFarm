<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:134e2a,50:1f7a45,100:7fdca4&height=230&section=header&text=Broiler%20Farming%20System&fontSize=46&fontColor=ffffff&animation=fadeIn&fontAlignY=34&desc=v1.1%20Next.js%20Remake%20%E2%80%A2%20Responsive%20%E2%80%A2%20MySQL%20%E2%80%A2%20Long-lived%20Node&descAlignY=56&descSize=16" width="100%" alt="header" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&duration=2800&pause=900&color=2E8B57&center=true&vCenter=true&width=900&lines=Modern+Farm+Management+%26+Marketplace;Next.js+15+%2B+TypeScript+%2B+Prisma+%2B+MySQL;Mobile-first+Responsive+for+All+Devices;Java+Spring+Boot+v1.0+kept+as+backup" alt="Typing SVG" />

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](./nextjs)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](./nextjs/tsconfig.json)
[![MySQL](https://img.shields.io/badge/MySQL-8.0.46-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](./Database.md)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma)](./nextjs/prisma/schema.prisma)
[![License](https://img.shields.io/badge/Version-1.1-2ea44f?style=for-the-badge)](./change.md)

<br/>

**[🚀 Run v1.1](./Run%20With%20Next%20JS.md)** · **[🗄️ Database](./Database.md)** · **[📖 About](./ABOUT_PROJECT.md)** · **[🧭 Migration](./change.md)** · **[🛠️ Legacy Run](./How%20To%20Run.md)**

</div>

---

## ✨ Version 1.1 (Current)

**v1.1** is the new Next.js (App Router) remake of the original Java Spring Boot system — redesigned to be **mobile/tablet/desktop responsive** with the same core business domains.

| Version | Status | Location |
|---|---|---|
| **v1.1 (Next.js)** | ✅ Active development | [/nextjs](./nextjs) |
| v1.0 (Java Spring Boot) | 📦 Backup/reference | root Java project (src/, pom.xml, oiler_db_full.sql) |

> **Deployment choice:** long-lived Node (web + worker + realtime). Full Prisma schema mapped to all 50 tables of oiler_db_full.sql (MySQL 8.0.46, utf8mb4). The original Java code is kept as backup/reference while v1.1 reaches full feature parity.

## 🧩 What v1.1 Includes

### ✅ Implemented foundation (runnable)
- ✅ Full Prisma schema for **50 tables / 27 enums / 69 FKs** from oiler_db_full.sql (it(1), decimal, datetime(6), exact column/FK parity)
- ✅ Modern responsive landing page (mobile-first)
- ✅ Register / Login / Logout flow with exact AuthResponse JSON contract
- ✅ JWT auth (jose) + role-specific HTTP-only cookies (dmin_auth_token, armer_auth_token, guest_auth_token), Bearer-only API auth, DB re-resolve
- ✅ Role dashboard shells (Farmer / Guest / Admin) + middleware route protection
- ✅ Core parity utilities: Myanmar numerals, Burmese phone/password rules, profanity filter, ApiError {timestamp,status,error,message} wrapper
- ✅ Long-lived Node worker / realtime / secured cron design + Dockerfile

### 🛣️ Same-feature domain roadmap (porting from Java backup)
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

## 🧱 Tech Stack (v1.1)

`	ext
Framework    Next.js 15 (App Router) + React 19
Language     TypeScript (strict)
UI           Tailwind CSS (responsive/mobile-first)
DB/ORM       Prisma + MySQL 8.0.46
Auth         JWT (jose) + bcryptjs + HTTP-only cookies
Validation   Zod
Legacy       Java 21 / Spring Boot 4.1 (backup)
`

## ⚡ Quick Start (v1.1)

`powershell
cd nextjs
npm install
Copy-Item .env.example .env
# edit .env (DATABASE_URL, JWT_SECRET)
npx prisma validate
npx prisma generate
npm run dev
`

Open: **http://localhost:8083**

> Full guide: **[Run With Next JS.md](./Run%20With%20Next%20JS.md)**

## 📁 Project Structure

`	ext
broiler-farming-system/
├─ nextjs/                     # v1.1 Next.js app (active)
│  ├─ src/app/                 # App Router pages + API routes
│  │  ├─ (public)/             # landing/login/register
│  │  ├─ farmer/dashboard/     # farmer shell
│  │  ├─ guest/dashboard/      # guest shell
│  │  ├─ admin/dashboard/      # admin shell
│  │  └─ api/v1/auth/          # auth API routes
│  ├─ src/server/              # auth/db/services/moderation
│  ├─ src/lib/                 # env/validation/http helpers
│  ├─ prisma/schema.prisma     # MySQL schema (50 tables)
│  └─ scripts/                 # worker + realtime
├─ boiler_db_full.sql          # MySQL 8.0.46 source-of-truth dump
├─ src/                        # v1.0 Java Spring Boot (backup)
├─ Run With Next JS.md         # v1.1 run guide
├─ Database.md                 # database design
├─ ABOUT_PROJECT.md            # project overview
├─ change.md                   # migration plan
└─ How To Run.md               # legacy Java run guide
`

## 🗄️ Database

v1.1 uses the same MySQL database design (oiler_db) with full schema parity (**50 tables / 27 enums / 69 FKs**).

See: **[Database.md](./Database.md)**

## 🔐 Auth / API Contract

- POST /api/v1/auth/register
- POST /api/v1/auth/login
- POST /api/v1/auth/logout?area=admin|farmer|guest
- Bearer JWT for API + role-specific HTTP-only cookies for web areas.
- Error shape:

`json
{ "timestamp": "...", "status": 400, "error": "Bad Request", "message": "..." }
`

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

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:134e2a,50:1f7a45,100:7fdca4&height=120&section=footer" width="100%" alt="footer" />

**v1.1 Next.js** · Java backup retained · Mobile responsive · Long-lived Node · Same core features roadmap

[Run Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About](./ABOUT_PROJECT.md) · [Migration](./change.md)

</div>
