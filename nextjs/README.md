# How To Run (Next.js v1.1)

This runs the new Next.js remake (v1.1) located in `nextjs/`.

## Prerequisites
- Node.js 20+
- npm
- MySQL 8+ (same `boiler_db` can be reused)

## Setup
```powershell
cd nextjs
npm install
Copy-Item .env.example .env
```

Edit `.env` if your MySQL credentials differ.

## Prisma (existing DB)
```powershell
npx prisma generate
```

> This v1.1 foundation maps core models to existing table names. Use `prisma db push` only for a fresh dev DB; for the existing production/dev data DB, prefer migrations/baseline planning.

## Run
```powershell
npm run dev
```
Open `http://localhost:8083`.

## Build
```powershell
npm run build
npm run start
```
