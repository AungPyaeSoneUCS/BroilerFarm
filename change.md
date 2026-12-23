# Change Log / Migration Plan (Spring Boot -> Next.js v1.1)

> **Docs:** [README](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

## Date
- 2026-12-23

## Scope
Migration of `broiler-farming-system` (Java 21, Spring Boot 4.1.0, MySQL 8.0.46 `boiler_db`) to **Next.js (App Router) + TypeScript**, with the Java project retained as backup.

## Confirmed decisions
- **ORM / DB:** Prisma + MySQL 8.0.46, reusing existing `boiler_db` and exact table/column/enum names from `boiler_db_full.sql`.
- **Deploy target:** **Long-lived Node** (web + `scripts/worker.ts` + `scripts/realtime.ts`, `Dockerfile`), with secured `/api/internal/cron/[job]` fallback.
- **Auth:** Custom JWT (`jose`) + `bcryptjs` + per-area HTTP-only cookies, preserving `Bearer` for `/api/*` and DB re-resolve on every request.

## v1.1 delivered so far
### Phase 2 — Database foundation (complete)
- `nextjs/prisma/schema.prisma` generated from `boiler_db_full.sql`: **50 models, 27 enums, 69 foreign keys**, validated with `npx prisma validate`.
- Exact compatibility: `@@map`/`@map` for all tables/columns, `BigInt` PKs, `bit(1)` booleans, `decimal(p,s)`, `datetime(6)`, `date`, MySQL `enum(...)` values, unique/composite keys and indexes.
- Baseline strategy documented: no destructive `db push` on existing shared DB; use `prisma migrate resolve` baseline.

### Phase 3 — Core utilities & auth (complete)
- `src/server/auth/jwt.ts` / `session.ts`: JWT claims `sub,userId,role,accountType`, area cookies (`admin_auth_token`, `farmer_auth_token`, `guest_auth_token`), Bearer-only API auth, DB re-resolve.
- `src/middleware.ts`: page area guards (`/admin/**`, `/farmer/**`, `/guest/**`).
- `src/lib/http/errors.ts`: `AppError` subclasses + `withApi()` preserving `ApiError { timestamp, status, error, message }` and Spring status mapping.
- `src/lib/myanmar-numerals.ts`: exact parity with `MyanmarNumberUtils` + Jackson Myanmar numeral modules.
- `src/lib/phone.ts`, `src/lib/password.ts`: exact rule order and Burmese error messages from `PhoneNumbers.java` / `PasswordPolicy.java`, exposed as Zod schemas.
- `src/server/moderation/profanity.ts` + `src/data/moderation/profanity-{en,my}.txt`.
- Auth API routes (`/api/v1/auth/register|login|logout`) with exact `AuthResponse` JSON contract.
- `npm run build` (Next 15 + TypeScript strict) passes cleanly.

### Non-serverless design
- `scripts/worker.ts`: long-lived cron/watchdog/startup catch-up loop (date-jump detection, idempotent job hooks).
- `scripts/realtime.ts`: Socket.IO realtime server with JWT handshake auth (install `socket.io` to enable).
- `src/app/api/internal/cron/[job]/route.ts`: `x-cron-secret`-protected external cron fallback.
- `nextjs/Dockerfile`: Node 20 long-lived deployment (port 8083 / 8084).

## Source system (inspected)
- Spring Boot 4.1.0, Java 21, Spring MVC/JPA/Hibernate, Spring Security (jjwt), MySQL `boiler_db` (`src/main/resources/db/migration/`, `boiler_db_full.sql`), JSP/JSTL + Thymeleaf, STOMP WebSocket, `@Scheduled` + `DailyRolloverWatchdog`, local uploads, Vonage SMS, PDF (openhtmltopdf), profanity word lists, Myanmar numeral handling.

## Target stack
| Area | Choice |
|---|---|
| Framework | Next.js 15 App Router, React 19, Node runtime |
| Language | TypeScript `strict: true` |
| UI | Tailwind CSS v4 (mobile-first responsive) |
| DB / ORM | Prisma + MySQL 8.0.46 (`boiler_db`) |
| Auth | Custom JWT (`jose`) + `bcryptjs` + HTTP-only cookies |
| Validation | Zod + Myanmar numeral preprocessors |
| Realtime | Socket.IO dedicated Node server |
| Cron/jobs | Long-lived `worker.ts` + secured internal cron routes |
| PDF | Playwright HTML-to-PDF with Pyidaungsu font |
| Files | Local disk dev; S3-compatible prod behind interface |
| SMS/Push | `@vonage/server-sdk` adapter; `web-push` |

## Phased vertical-slice order
1. Architecture & Plan — done
2. Database Schema (full 50-table Prisma schema) — **done**
3. Core Utilities & Auth — **done**
4. Farm/Batch/DailyLog — next
5. Medicine/Alarms/Notifications
6. Estimation/Expense/Profit/Variance
7. Marketplace/Orders
8. Payments/Licenses/Premium
9. Admin/Analytics/Reports/Logs
10. Chat/GroupChat/Chatbot/Moderation
11. Hardening/Cutover

## Parity rules for remaining slices
- Preserve exact JSON request/response shapes, field names and HTTP status codes (`ApiError` contract).
- Wrap multi-step writes in `prisma.$transaction`; use `$queryRaw SELECT ... FOR UPDATE` for Spring `@Transactional` + pessimistic lock hotspots (farm next-batch, licence capacity, order/payment review).
- Preserve `utf8mb4` Burmese text and Pyidaungsu font shaping in PDFs/vouchers; keep `/uploads/**` URL contract.

