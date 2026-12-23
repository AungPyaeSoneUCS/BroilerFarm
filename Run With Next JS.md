# 🚀 Run With Next.js (v1.1)

> **Docs:** [README](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

> The modern, mobile-responsive Next.js version of the Broiler Farming System.
> For the legacy Spring Boot run guide, see [How To Run.md](./How%20To%20Run.md).

---

## At a glance

| | |
|---|---|
| **App** | Next.js 15 (App Router) + React 19 + TypeScript (strict) |
| **DB** | MySQL 8.0.46 — `boiler_db` (existing dump: [`boiler_db_full.sql`](./boiler_db_full.sql)) |
| **ORM** | Prisma (50 models, 27 enums, 69 FKs — full schema parity) |
| **Auth** | JWT (`jose`) + bcrypt + role-specific HTTP-only cookies |
| **Deploy model** | Long-lived Node (web + worker + realtime sidecar) |
| **Default port** | `8083` (web), `8084` (realtime) |

## Prerequisites

- **Node.js 20+** and **npm**
- **MySQL 8.0.46** running with database `boiler_db`
- (Optional) `socket.io` for realtime chat: `npm i socket.io` inside `nextjs/`

## 1. Install

```powershell
cd nextjs
npm install
Copy-Item .env.example .env
```

## 2. Configure environment (`nextjs/.env`)

```env
PORT=8083
DATABASE_URL="mysql://root:root@localhost:3305/boiler_db"
JWT_SECRET="replace-with-a-strong-secret-at-least-32-bytes"
JWT_EXPIRATION_MS=604800000
OPAQUE_ID_SECRET="replace-with-a-strong-secret"
UPLOAD_DIR="uploads"
APP_URL="http://localhost:8083"
CRON_SECRET="replace-with-strong-cron-secret"
REALTIME_PORT=8084
```

> Keep `JWT_SECRET` stable across restarts; changing it invalidates existing sessions.

## 3. Prisma (existing database)

```powershell
npx prisma validate
npx prisma generate
```

**Important:** this schema is mapped to the existing `boiler_db` (50 tables).  
- Fresh local dev DB only: `npx prisma db push`
- Existing/shared DB: **baseline migrations** (`prisma migrate resolve`) — do **not** destructive push/reset.

## 4. Run (long-lived Node)

```powershell
npm run dev        # web (App Router + API) on :8083
npm run worker     # cron/watchdog/startup-catch-up sidecar
npm run realtime   # Socket.IO chat server on :8084 (needs socket.io)
```

Open: **http://localhost:8083**

## 5. Production build

```powershell
npm run build
npm run start      # serves on :8083
```

Docker (web image):
```powershell
cd nextjs
docker build -t broiler-farming-next .
docker run --env-file .env -p 8083:8083 broiler-farming-next
```
> Run `npm run worker` / `npm run realtime` as separate long-lived processes (or containers) alongside the web app.

## Main routes

| Area | URL |
|---|---|
| Public home | `/` |
| Login / Register | `/login`, `/register` |
| Farmer dashboard | `/farmer/dashboard` |
| Guest dashboard | `/guest/dashboard` |
| Admin dashboard | `/admin/dashboard` |

## Implemented API (v1.1 foundation)

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/api/v1/auth/register` | creates FREE user; returns `AuthResponse` + sets role cookie |
| POST | `/api/v1/auth/login` | returns `AuthResponse` + sets role cookie |
| POST | `/api/v1/auth/logout?area=admin\|farmer\|guest` | clears area cookie (or all) |
| POST | `/api/internal/cron/[job]` | secured by `x-cron-secret` |

**Auth contract:** `Authorization: Bearer <JWT>` for `/api/**`; role-specific HTTP-only cookies for page areas (`admin_auth_token`, `farmer_auth_token`, `guest_auth_token`).  
**Error contract:** `{ "timestamp", "status", "error", "message" }`.

## Troubleshooting

- **DB connection error:** verify MySQL is running, port/db/user/password match `DATABASE_URL`.
- **`P1012` / Prisma errors:** run `npx prisma validate` and `npx prisma generate`.
- **Port in use:** `npm run dev -- -p 3000` (and update `APP_URL`).
- **Auth/cookie issues:** clear site cookies/localStorage, confirm `JWT_SECRET` unchanged.
- **Realtime not starting:** install optional dep `npm i socket.io` in `nextjs/`.

## Related docs

- [README.md](./README.md) — project overview
- [ABOUT_PROJECT.md](./ABOUT_PROJECT.md) — features, roles, architecture
- [Database.md](./Database.md) — schema & table design
- [How To Run.md](./How%20To%20Run.md) — legacy Java (v1.0) run guide
- [change.md](./change.md) — migration plan & progress
- [nextjs/README.md](./nextjs/README.md) — app-local notes

