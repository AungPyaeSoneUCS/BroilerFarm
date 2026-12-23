# Broiler Farming System v1.1 (Next.js)

This folder contains the **v1.1 Next.js remake** of the Broiler Farming System (Java Spring Boot v1.0 is kept as backup in the repository root).

## Stack
- Next.js 15 (App Router) + React 19
- TypeScript (strict)
- Tailwind CSS v4 (responsive/mobile-first)
- Prisma ORM + MySQL
- Auth: JWT (`jose`) + bcrypt + role-specific HTTP-only cookies
- Validation: Zod

## Included in this v1.1 foundation
- Responsive landing page
- Register/Login/Logout (`/api/v1/auth/*`)
- Role-aware dashboard shells: farmer / guest / admin
- Middleware route protection
- Prisma schema mapping for core tables (`users`, `farms`, `batches`) compatible with existing MySQL naming

## Prerequisites
- Node.js 20+
- MySQL 8+ (`boiler_db`)

## Setup
```powershell
cd nextjs
npm install
Copy-Item .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="mysql://root:root@localhost:3305/boiler_db"
JWT_SECRET="replace-with-a-strong-secret-at-least-32-bytes"
JWT_EXPIRES_IN="7d"
APP_URL="http://localhost:8083"
```

## Prisma
```powershell
npx prisma generate
```

> Use existing `boiler_db` data where possible. For a fresh dev DB you can use `npx prisma db push`; for existing shared DBs, prefer reviewed migrations/baseline.

## Run
```powershell
npm run dev
```
Open http://localhost:8083

## Build
```powershell
npm run build
npm run start
```

## API (implemented)
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout?area=admin|farmer|guest`

## Feature parity roadmap
The following v1.0 domains are planned to be ported into v1.1 in slices:
Farm/Batch CRUD, Daily Logs, Inventory/Expenses, Medicine/Alarms/Tasks, Estimation/Profit/Variance, Marketplace/Orders, Licenses, Payments/Premium, Notifications/Chat, Admin/Reports/Moderation, Myanmar numeral/phone validation parity, cron/worker jobs.
