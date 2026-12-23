# How To Run

> **v1.1 (Next.js) is the active version.** For the recommended Next.js run guide, see **[Run With Next JS.md](./Run%20With%20Next%20JS.md)**.  
> Also see: [Database.md](./Database.md) · [ABOUT_PROJECT.md](./ABOUT_PROJECT.md) · [change.md](./change.md) · [README.md](./README.md)


## v1.1 — Next.js (Recommended / Active)

The v1.1 remake is in the `nextjs/` folder.

### Prerequisites
- Node.js 20+
- npm
- MySQL 8+ (`boiler_db`, can reuse existing DB)

### 1. Install
```powershell
cd nextjs
npm install
Copy-Item .env.example .env
```

Edit `nextjs/.env`:
```env
DATABASE_URL="mysql://root:root@localhost:3305/boiler_db"
JWT_SECRET="replace-with-a-strong-secret-at-least-32-bytes"
JWT_EXPIRES_IN="7d"
APP_URL="http://localhost:8083"
```

### 2. Validate schema & generate Prisma client
```powershell
npx prisma validate
npx prisma generate
```
> Full 50-table schema from `boiler_db_full.sql`. For an existing `boiler_db`, baseline Prisma migrations (`prisma migrate resolve`) instead of `prisma db push`.

### 3. Run (long-lived Node)
```powershell
npm run dev      # web on :8083
npm run worker   # cron/watchdog sidecar
npm run realtime # chat server on :8084 (requires: npm i socket.io)
```
Open: `http://localhost:8083`

### 4. Production build
```powershell
npm run build
npm run start
```

### Main v1.1 URLs
- `/` — responsive landing page
- `/login` — login
- `/register` — register (Farmer/Guest)
- `/farmer/dashboard` — farmer dashboard
- `/guest/dashboard` — guest dashboard
- `/admin/dashboard` — admin dashboard

### v1.1 API (implemented foundation)
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout?area=admin|farmer|guest`

---

## v1.0 — Java Spring Boot (Backup)

Legacy backup version remains in the repository root.

### Prerequisites
- Java 21
- MySQL 8+
- Maven wrapper included

### Run
```powershell
# from repo root
$env:JWT_SECRET="replace-with-strong-secret-at-least-32-bytes"
$env:OPAQUE_ID_SECRET="replace-with-a-strong-secret"
$env:ADMIN_BOOTSTRAP_PASSWORD="ChangeMe123!"
.\mvnw.cmd spring-boot:run
```

Default URL: `http://localhost:8083`

### Legacy DB config
`src/main/resources/application.properties` (default local):
- `jdbc:mysql://localhost:3305/boiler_db`
- user: `root`
- password: `root`

## Troubleshooting

- **DB connection error:** confirm MySQL is running, port/db/user/password match `.env` or `application.properties`.
- **Port in use:** change Next.js port with `npm run dev -- -p 3000` or Spring `server.port`.
- **Auth issues:** clear cookies/localStorage and sign in again.
- **Prisma error:** run `npx prisma generate` after install/schema changes.

