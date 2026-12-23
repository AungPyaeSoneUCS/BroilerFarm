# Change Log / Migration Plan (Spring Boot -> Next.js v1.1)

## Date
- 2026-05-08

## Scope
This document records the migration plan and v1.1 remake progress for migrating the existing `broiler-farming-system` (Java 21, Spring Boot 4.1.0, Maven, MySQL, JSP/Thymeleaf, STOMP WebSocket, Quartz/Spring scheduling) to a modern **Next.js (App Router) + TypeScript** application.

> **v1.1 status:** Next.js foundation created in `/nextjs` (responsive UI + auth + Prisma core schema). Java project remains as backup/reference. Feature parity is being ported in vertical slices.

## v1.1 delivered (foundation)
- Next.js 15 App Router + React 19 + TypeScript strict + Tailwind v4 responsive UI.
- Prisma + MySQL schema mapping for core entities (`users`, `farms`, `batches`) with existing table/column names.
- Auth APIs: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`.
- JWT (`jose`) + bcrypt password hashing.
- Role-specific HTTP-only cookies (`admin_auth_token`, `farmer_auth_token`, `guest_auth_token`).
- Middleware route protection for `/admin`, `/farmer`, `/guest`.
- Mobile/desktop responsive pages: landing, login, register, farmer/guest/admin dashboard shells.
- API error shape preserved: `{ timestamp, status, error, message }`.

## Source system (inspected)

- **Backend:** Spring Boot 4.1.0, Java 21, Spring MVC, Spring Data JPA (Hibernate), Spring Security, Bean Validation, Lombok.
- **DB:** MySQL (`jdbc:mysql://localhost:3305/boiler_db`, `spring.jpa.hibernate.ddl-auto=update`) with SQL migrations under `src/main/resources/db/migration/`.
- **Auth:** Custom JWT (jjwt), `Bearer` token for `/api/**`, role-specific HTTP-only cookies (`admin_auth_token`, `farmer_auth_token`, `guest_auth_token`) for server-rendered page routes; roles/account types (`ADMIN`, `PAID`/`FREE` role, `FARMER`/`GUEST` account type); DB re-resolve on every request (ban/role changes take effect immediately).
- **Web/UI:** JSP (`WEB-INF/jsp/admin|farmer|guest|public`), Thymeleaf (`templates/site/*`, report templates), static JS/CSS under `src/main/resources/static/*`.
- **Realtime:** STOMP over WebSocket/SockJS (`/ws`, `/topic`, `/queue`, user destinations) for P2P/group chat.
- **Jobs:** `@Scheduled` jobs + `DailyRolloverWatchdog` (fixed-delay date-change detection) + startup catch-up.
- **Files:** Local uploads under `uploads/` served as `/uploads/**` (images/pdf; 10MB file / 55MB request).
- **Integrations:** Vonage SMS, PDF reports (Thymeleaf + openhtmltopdf), profanity/moderation wordlists, Myanmar numeral handling.
- **Domain size:** ~70 controllers, ~40 entities, ~22 enums, 150+ services, 80+ DTO groups, 20+ SQL migrations.

## Target stack (v1.1)

| Area | Choice | Rationale |
|---|---|---|
| Framework | Next.js (App Router), React 19, Node runtime | Responsive modern web/mobile UX; server+API in one app. |
| Language | TypeScript (`strict: true`) | Safety for large migration. |
| Styling | Tailwind CSS | Mobile-first responsive UI. |
| DB / ORM | Prisma + MySQL 8 | Keeps existing MySQL data/table compatibility. |
| Auth | Custom JWT (`jose`) + `bcryptjs` + HTTP-only cookies | Preserves existing auth/cookie/role semantics. |
| Validation | Zod (+ preprocessors) | Replaces Jakarta/custom validation and Myanmar numeral parsing. |
| Realtime | Socket.IO on a dedicated Node realtime process | STOMP broker semantics not serverless-safe. |
| Cron/jobs | Dedicated worker (`node-cron`/timers) or secured internal cron routes | Replaces `@Scheduled`/watchdog/startup catch-up safely. |
| PDF | Playwright HTML-to-PDF | Preserves report templates and Burmese/Unicode font shaping. |
| Files | Local disk (dev) / S3-compatible storage (prod) behind interface | Preserves `/uploads/...` URL contract. |
| SMS/Push | Vonage SDK behind interface; web-push | Mirrors current behavior. |

## Mapping (Spring -> Next.js)

| Spring Boot | Next.js / TypeScript | Notes |
|---|---|---|
| `@RestController` `/api/v1/**` | `src/app/api/v1/**/route.ts` | Keep paths, methods, JSON shapes, status codes. |
| `service/*ServiceImpl` | `src/server/services/*.service.ts` | Preserve business rules and ownership/licence gates. |
| `entity/*` + enums | `prisma/schema.prisma` + TS types | Map to existing table/column names; preserve enums/snapshots. |
| `dto/*` + Bean Validation | Zod schemas + inferred TS types | Keep request/response field names. |
| `SecurityConfig` + JWT filter/handlers | `middleware.ts` + `server/auth/*` + `http/errors.ts` | Preserve public GETs, role/area rules, 401/403 JSON vs page redirect. |
| JSP/Thymeleaf views | App Router pages/components | Responsive React UI. |
| WebSocket/STOMP chat | Socket.IO realtime service | Keep payload/auth semantics. |
| `@Scheduled` / watchdog | worker cron + secured cron routes | Idempotent jobs; clock-injected `now()`. |

## Phased vertical-slice plan

1. **Architecture & plan** - done (this document).
2. **Database foundation** - started (core models mapped; full schema next).
3. **Core/auth/utilities** - started (auth + middleware + error shape; full parity utilities next).
4. **Farm/Batch/DailyLog** - next.
5. **Medicine/Alarms/Notifications**.
6. **Estimation/Expense/Profit/Variance**.
7. **Marketplace/Orders**.
8. **Payments/Licenses/Premium/Admin config**.
9. **Admin/Analytics/Reports/Logs**.
10. **Chat/GroupChat/Chatbot**.
11. **Hardening/cutover** - contract tests, data baseline, Docker, performance, decommission.

## Key risks / non-1:1 areas

- **Transactions/locks:** preserve pessimistic-lock races using Prisma `$transaction` + `SELECT ... FOR UPDATE`.
- **Cron/watchdog:** requires long-lived worker; serverless needs secured cron endpoints. Keep jobs idempotent.
- **WebSockets/STOMP:** not serverless-native; use dedicated realtime service.
- **Local uploads:** ephemeral on serverless; use S3-compatible storage in prod while keeping `/uploads/` URL contract.
- **Schema drift:** baseline Prisma against existing MySQL schema/migrations; no destructive sync.
- **Auth parity:** preserve per-area cookies, path-bound cookie selection, DB re-resolve per request.
- **Myanmar/Unicode:** preserve Myanmar numeral parsing/formatting and Pyidaungsu font shaping in PDFs/vouchers.
- **API parity:** keep JSON field names and HTTP status codes stable.

## Confirmation/defaults for next slice
- Use **Prisma + MySQL** and keep existing `boiler_db` / table names.
- Prefer **long-lived Node** deployment for simplest parity (web + worker + realtime), with serverless split as option.
- Migrate by **vertical slice** (API + responsive UI per domain) while keeping Java backup.
