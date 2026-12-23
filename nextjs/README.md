# Broiler Farming System v1.1 (Next.js)

Modern responsive remake of the Java Spring Boot system. **Long-lived Node deployment** (web + worker + realtime) chosen for full parity with cron/watchdog, STOMP chat, and local file uploads.

## Stack
- Next.js 15 (App Router) + React 19 + TypeScript (strict)
- Tailwind CSS v4 (mobile-first responsive)
- Prisma ORM + MySQL 8.0.46 (`boiler_db`, `utf8mb4`, exact 50-table schema from `boiler_db_full.sql`)
- Auth: JWT (`jose` HS256) + `bcryptjs` + role-specific HTTP-only cookies
- Validation: Zod + Myanmar numeral preprocessors

## Implemented in v1.1
- **Full database schema:** `prisma/schema.prisma` mapped to all **50 tables / 27 enums / 69 FKs** in `boiler_db_full.sql`, preserving `bit(1)` booleans, `decimal(p,s)`, `datetime(6)`, `date`, indexes and composite keys. Validated with `npx prisma validate`.
- **Auth parity:** `POST /api/v1/auth/register`, `/login`, `/logout`; exact `AuthResponse` JSON shape; `Bearer` for `/api/*`, path-bound per-area cookies for pages, DB re-resolve on every request.
- **Core utilities:** `myanmar-numerals.ts`, `phone.ts`, `password.ts` (exact Burmese rule/message parity with Java), `server/moderation/profanity.ts` + loaded word lists, `lib/http/errors.ts` (`ApiError {timestamp,status,error,message}`).
- **Security:** `src/middleware.ts` page-area guards + `src/server/auth/session.ts` and `guards.ts`.
- **Responsive UI:** landing, login, register, farmer/guest/admin dashboard shells.
- **Non-serverless design:** `scripts/worker.ts` (cron/watchdog/startup catch-up), `scripts/realtime.ts` (Socket.IO chat), secured `POST /api/internal/cron/[job]`, `Dockerfile`.

## Prerequisites
- Node.js 20+
- MySQL 8.0.46 (`boiler_db`)

## Setup
```powershell
cd nextjs
npm install
Copy-Item .env.example .env
```

Edit `.env` (DATABASE_URL, JWT_SECRET, OPAQUE_ID_SECRET, CRON_SECRET).

## Prisma
```powershell
npx prisma validate
npx prisma generate
```

> For the existing `boiler_db`, baseline migrations (`prisma migrate resolve`) instead of `prisma db push` to avoid destructive changes. `prisma db push` is for fresh dev databases only.

## Run (long-lived Node)
```powershell
npm run dev          # web on :8083
npm run worker       # cron/watchdog/startup catch-up sidecar
npm run realtime     # chat server on :8084 (requires: npm i socket.io)
```

Production:
```powershell
npm run build
npm run start
```
Or with Docker: `docker build -t broiler-farming-next .`

## API (implemented foundation)
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout?area=admin|farmer|guest`
- `POST /api/internal/cron/[job]` (requires `x-cron-secret`)

## Related docs
- [../README.md](../README.md) — project overview
- [../Run With Next JS.md](../Run%20With%20Next%20JS.md) — full run guide
- [../Database.md](../Database.md) — database design
- [../ABOUT_PROJECT.md](../ABOUT_PROJECT.md) — project details
- [../change.md](../change.md) — migration plan

## Feature parity roadmap
Farm/Batch/DailyLog → Medicine/Alarms/Notifications → Estimation/Expense/Profit → Marketplace/Orders → Payments/Licenses → Admin/Analytics/Reports → Chat/Chatbot, preserving JSON shapes, HTTP statuses, `@Transactional` boundaries (Prisma `$transaction` + `SELECT ... FOR UPDATE`), Myanmar Unicode and Pyidaungsu PDF font shaping.

