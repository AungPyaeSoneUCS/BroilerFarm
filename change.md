<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:3a1d5c,50:6d3fb8,100:8a4fff&height=150&section=header&text=Migration%20%26%20Change%20Log&fontSize=42&fontColor=ffffff&desc=Spring%20Boot%2FJSP%20%E2%86%92%20Next.js%20Root%20App%20(legacy-exact%20UI)&descAlignY=74&descSize=15" width="100%" alt="Migration" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&duration=2600&pause=900&color=8A4FFF&center=true&vCenter=true&width=920&lines=Root-level+Next.js+migration+completed;Same+design%2C+fonts%2C+styles%2C+pages%2C+and+assets;API+parity+in+progress+with+safe+compatibility+fallback" alt="typing" />

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/🏠_Home-134e2a?style=for-the-badge" alt="Home" /></a>
  <a href="./Run%20With%20Next%20JS.md"><img src="https://img.shields.io/badge/🚀_Run_Next.js-1f7a45?style=for-the-badge" alt="Run" /></a>
  <a href="./Database.md"><img src="https://img.shields.io/badge/🗄️_Database-0b5c8a?style=for-the-badge" alt="Database" /></a>
  <a href="./ABOUT_PROJECT.md"><img src="https://img.shields.io/badge/📘_About-8a5a1f?style=for-the-badge" alt="About" /></a>
  <a href="./change.md"><img src="https://img.shields.io/badge/🧭_Migration-5a3f8a?style=for-the-badge" alt="Migration" /></a>
</p>

</div>

> **Docs navbar:** [Home](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

## Latest update (2026-12-25) — Root Next.js migration

### Goal
Replace the active Spring Boot/JSP root app with a **Next.js app at repository root** while keeping the **same UI design, fonts, styles, assets, page structure, and core functions**.

### What was completed

#### 1) Root app migration
- Moved the Next.js foundation from `nextjs/` to the repository root.
- Removed `nextjs/` as a nested app and made root the active app (`package.json`, `src/`, `prisma/`, `scripts/`, `public/`).
- Preserved legacy Java source locally as `legacy-java/` (ignored) and kept `old-design-of-code/` as local UI reference (ignored).

#### 2) Legacy UI port (exact design)
- Copied legacy static assets verbatim into `public/` (`public_assets/`, `shared/`, `admin/`, `farmer/`, `guest/`, fonts/images/icons/sounds).
- Preserved original head/load order (Google Fonts, Bootstrap 5.3.3, Bootstrap Icons, legacy CSS/JS).
- Ported pages to Next.js TSX with original markup/classes/IDs/Burmese text:
  - Public: `/`, `/breeds`, `/articles`, `/faq`, `/guide`
  - Auth: `/login`, `/register`
  - Dashboards: all farmer/guest/admin JSP pages
  - Voucher: `/farmer/estimation-voucher` (server-rendered, Myanmar numeral formatting)
- Added legacy route redirects in `next.config.mjs`.

#### 3) Backend/API compatibility (incremental)
- Kept/implemented auth parity: `/api/v1/auth/login`, `/register`, `/logout` (legacy `AuthResponse` + area cookies/Bearer contract).
- Added core compatibility endpoints used by legacy UI JS:
  - `/api/v1/breeds`, `/api/v1/breed-families`, `/api/v1/article-categories`, `/api/v1/faqs`, `/api/v1/knowledge-posts`
  - `/api/v1/users/me`
  - `/api/v1/notifications/*` (including unread-count/read endpoints)
  - `/api/v1/feedback-tickets`
- Added safe fallback for not-yet-ported legacy endpoints: `/api/v1/[...rest]`
  - returns safe JSON defaults for common GET badge/count/list calls
  - returns JSON `501` for unported mutating endpoints (no UI crash)

#### 4) Build verification
- `npx tsc --noEmit` passed.
- `npm run build` passed.

## Current architecture (active)

```mermaid
flowchart TB
  B["Browser<br/>Legacy-exact pages + legacy JS"] --> NX["Next.js 15 App Router (root)"]
  NX --> MW["middleware.ts<br/>/admin /farmer /guest guards"]
  NX --> API["/api/v1/* Route Handlers"]
  API --> DTO["src/server/api/dto.ts + http.ts"]
  API --> AUTH["src/server/auth/*"]
  DTO --> PRISMA["Prisma Client"]
  AUTH --> PRISMA
  PRISMA --> MYSQL[("MySQL boiler_db")]
  NX --> STATIC["public/* verbatim legacy assets"]
```

## Modern project structure

```text
.
├─ src/app/                # routes (home/site/auth/dashboard/voucher/api)
├─ src/components/         # HeadLinks / LegacyScripts / SiteChrome
├─ src/server/             # auth, db, dto/http, services
├─ public/                 # original legacy assets (verbatim)
├─ prisma/schema.prisma    # MySQL schema (legacy parity)
├─ scripts/                # worker, realtime, JSP->TSX converter
└─ *.md                    # updated modern docs
```

## How to build / run (active)

```powershell
npm install
Copy-Item .env.example .env
npx prisma generate
npm run typecheck
npm run build
npm run dev   # http://localhost:8083
```

Full guide: [Run With Next JS.md](./Run%20With%20Next%20JS.md)

## What is still pending (next slices)

The UI and core shell are ported, but **not every legacy business API** has been ported yet. Remaining work is to implement the rest of `/api/v1/*` handlers used by legacy JS (farm/batch/daily-log/marketplace/orders/admin management/chat/etc.) with Prisma and the same JSON contracts.

### Priority next endpoints
1. Farms/batches/daily logs/inventory/expenses
2. Marketplace sales posts/buy requests/orders/payment slips
3. Admin management/config/reports endpoints
4. Chat/group-chat/realtime integration endpoints

## Notes / constraints

- Do not break legacy JS contracts (DOM IDs/classes and JSON shapes).
- Keep MySQL/Burmese/number/date formatting parity.
- Avoid destructive DB commands against shared `boiler_db`.

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=rect&color=0:3a1d5c,100:8a4fff&height=40&section=footer" width="100%" alt="footer" />
</div>
