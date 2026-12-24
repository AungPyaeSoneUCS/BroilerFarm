<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:0f5132,50:1f7a45,100:2ea44f&height=150&section=header&text=Run%20With%20Next.js&fontSize=44&fontColor=ffffff&desc=Root%20App%20%E2%80%A2%20Legacy-Exact%20UI%20%E2%80%A2%20Prisma%20%2B%20MySQL&descAlignY=74&descSize=16" width="100%" alt="Run With Next.js" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&duration=2600&pause=900&color=2EA44F&center=true&vCenter=true&width=860&lines=Install+%E2%86%92+Configure+.env+%E2%86%92+Prisma+Generate+%E2%86%92+Run;Root+Next.js+app+%28no+nextjs%2F+folder%29;npm+run+dev+%E2%80%A2+npm+run+worker+%E2%80%A2+npm+run+realtime" alt="typing" />

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/🏠_Home-134e2a?style=for-the-badge" alt="Home" /></a>
  <a href="./Run%20With%20Next%20JS.md"><img src="https://img.shields.io/badge/🚀_Run_Next.js-1f7a45?style=for-the-badge" alt="Run" /></a>
  <a href="./Database.md"><img src="https://img.shields.io/badge/🗄️_Database-0b5c8a?style=for-the-badge" alt="Database" /></a>
  <a href="./ABOUT_PROJECT.md"><img src="https://img.shields.io/badge/📘_About-8a5a1f?style=for-the-badge" alt="About" /></a>
  <a href="./change.md"><img src="https://img.shields.io/badge/🧭_Migration-5a3f8a?style=for-the-badge" alt="Migration" /></a>
</p>

</div>

> **Docs navbar:** [Home](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

## Quick start (Windows / PowerShell)

```powershell
# from repo root
npm install

# create env file
Copy-Item .env.example .env
# then edit .env (DATABASE_URL, JWT_SECRET, etc.)

# prisma client
npx prisma validate
npx prisma generate

# run web app
npm run dev
```

Open: **http://localhost:8083**

## What you need

| Requirement | Notes |
|---|---|
| Node.js | 20+ recommended (Next.js 15) |
| npm | comes with Node |
| MySQL | 8.0+ recommended, database `boiler_db` |
| Git | for clone/pull/push |

## Environment (`.env`)

Create `.env` from `.env.example`:

```env
PORT=8083
DATABASE_URL="mysql://root:root@localhost:3306/boiler_db"
JWT_SECRET="replace-with-a-strong-secret-at-least-32-bytes"
JWT_EXPIRATION_MS=604800000
OPAQUE_ID_SECRET="replace-with-a-strong-secret"
UPLOAD_DIR="uploads"
APP_URL="http://localhost:8083"
CRON_SECRET="replace-with-strong-cron-secret"
REALTIME_PORT=8084
```

### Important
- Use the **real MySQL port** on your machine (common: `3306`; some local setups use `3307`).
- Do **not** run `prisma db push` against an existing shared/prod-like DB unless you intend schema changes.
- `.env` is gitignored.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js dev server on port 8083 |
| `npm run build` | `prisma generate` + production build |
| `npm run start` | Start production server on port 8083 |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run worker` | Long-lived cron/watchdog sidecar |
| `npm run realtime` | Socket.IO realtime sidecar (port 8084) |
| `npm run db:validate` | Validate Prisma schema |
| `npm run db:generate` | Generate Prisma client |

## Run the full local stack

Use separate terminals:

```powershell
# terminal 1 - web
npm run dev
```

```powershell
# terminal 2 - worker/cron sidecar (optional but recommended)
npm run worker
```

```powershell
# terminal 3 - realtime sidecar (optional)
npm run realtime
```

## Build for production

```powershell
npm install
npx prisma generate
npm run typecheck
npm run build
npm run start
```

## Project structure (root)

```text
.
├─ src/app/                 # Next.js routes (pages + /api/v1 + internal cron)
├─ src/components/          # shared UI/layout/script helpers
├─ src/server/              # auth, db, dto/http helpers, services
├─ public/                  # legacy static assets (verbatim)
├─ prisma/schema.prisma     # MySQL schema (50 models)
├─ scripts/worker.ts        # cron/watchdog
├─ scripts/realtime.ts      # realtime server
├─ .env.example
└─ package.json
```

## Troubleshooting

- **Login/API fails / DB error**: check `DATABASE_URL`, MySQL service, port, DB name `boiler_db`.
- **Prisma client missing**: run `npx prisma generate`.
- **Port 8083 in use**: stop the other process or run `next dev -p 8085` (and update APP_URL if needed).
- **Page loads but some data actions fail**: some legacy `/api/v1/*` business endpoints are still being ported; fallback returns safe JSON/501.
- **Legacy Java files**: kept locally under `legacy-java/` (ignored), not the active app.

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=rect&color=0:0f5132,100:2ea44f&height=40&section=footer" width="100%" alt="footer" />
</div>
