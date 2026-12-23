# Change Log / Migration Plan (Spring Boot -> Next.js)

## Date
- 2026-05-08

## Scope
This document records the **Phase 1 architecture & migration plan** for migrating the existing `broiler-farming-system` (Java 21, Spring Boot 4.1.0, Maven, MySQL, JSP/Thymeleaf, STOMP WebSocket, Quartz/Spring scheduling) to a modern **Next.js (App Router) + TypeScript** application.

> Status: **Planning only (no runtime code migrated yet).** The existing Spring Boot system remains the source of truth.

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

## Target stack (recommended)

| Area | Choice | Rationale |
|---|---|---|
| Framework | Next.js (latest stable, App Router), React 19, Node runtime | App Router requested; Node runtime required for crypto/fs/ws/pdf. |
| Language | TypeScript (`strict: true`) | Requested. |
| Styling | Tailwind CSS + shadcn/ui (Radix) | Replaces JSP/Thymeleaf/static CSS; preserves UI control. |
| DB / ORM | Prisma + MySQL 8 (`provider = "mysql"`) | Keeps existing MySQL data/table compatibility; typed schema/client. |
| Auth | Custom JWT (`jose`) + `bcryptjs` + HTTP-only cookies | Preserves exact cookie/claim/role semantics and per-area sessions. |
| Validation | Zod (+ preprocessors) | Replaces Jakarta/custom validation and Myanmar numeral parsing. |
| Realtime | Socket.IO on a dedicated Node realtime process | STOMP broker semantics not serverless-safe. |
| Cron/jobs | Dedicated worker (`node-cron`/timers) or secured internal cron routes | Replaces `@Scheduled`/watchdog/startup catch-up safely. |
| PDF | Playwright HTML-to-PDF | Preserves report templates and Burmese/Unicode font shaping. |
| Files | Local disk (dev) / S3-compatible storage (prod) behind interface | Preserves `/uploads/...` URL contract. |
| SMS/Push | Vonage SDK behind interface; `web-push` + existing PWA assets | Mirrors current SMS/push behavior. |

## Proposed Next.js structure

```text
broiler-farming-next/
  .env.local
  Dockerfile
  next.config.ts
  middleware.ts
  package.json
  prisma/
    schema.prisma
    migrations/
    seed.ts
  public/
    manifest.json
    sw.js
    assets/
  scripts/
    worker.ts
    realtime.ts
  src/
    app/
      layout.tsx
      globals.css
      (public)/...
      admin/(protected)/...
      farmer/(protected)/...
      guest/(protected)/...
      api/v1/... (route handlers)
      api/internal/cron/[job]/route.ts
      api/uploads/[...path]/route.ts
    components/ (ui, layout, domain)
    server/
      db/prisma.ts
      auth/ (jwt.ts, session.ts, guards.ts, password.ts)
      services/ (*.service.ts)
      realtime/
      jobs/
      storage/file-storage.ts
      pdf/
      sms/
      moderation/profanity.ts
    lib/
      env.ts
      http/errors.ts
      http/route.ts
      api-client.ts
      myanmar-numerals.ts
      phone.ts
      password.ts
      validations/
    types/
    hooks/
    data/moderation/
  tests/
```

## Migration mapping (Spring -> Next.js)

| Spring Boot | Next.js / TypeScript | Notes |
|---|---|---|
| `@RestController` `/api/v1/**` | `src/app/api/v1/**/route.ts` | Keep paths, methods, JSON shapes, status codes. |
| `service/*ServiceImpl` | `src/server/services/*.service.ts` | Preserve business rules and ownership/licence gates. |
| `entity/*` + enums | `prisma/schema.prisma` + TS types | Map to existing table/column names; preserve enums/snapshots. |
| `dto/*` + Bean Validation | Zod schemas + inferred TS types | Keep request/response field names. |
| `SecurityConfig` + JWT filter/handlers | `middleware.ts` + `server/auth/*` + `http/errors.ts` | Preserve public GETs, role/area rules, 401/403 JSON vs page redirect. |
| `JwtService` | `server/auth/jwt.ts` (jose) | Same claims/expiry/secret semantics. |
| `UserPrincipal` / user-details | `server/auth/session.ts` | Re-resolve user per request; banned/role change immediate. |
| `GlobalExceptionHandler` | `lib/http/errors.ts` + `withApi()` | Keep `ApiError {timestamp,status,error,message}` and status mapping. |
| JSP/Thymeleaf views | App Router pages/components | `(public)`, `admin`, `farmer`, `guest`; JSTL -> JSX. |
| Static JS controllers | Client Components/hooks | Replace page scripts with typed fetch/state. |
| WebSocket/STOMP chat | Socket.IO realtime service | Keep payload/auth semantics; not serverless. |
| `@Scheduled` / watchdog | worker cron + secured cron routes | Idempotent jobs; clock-injected `now()`. |
| `FileStorageServiceImpl` | `server/storage/file-storage.ts` | Same validation, UUID names, `/uploads/` URLs. |
| PDF reports (Thymeleaf+openhtmltopdf) | Playwright + HTML templates + Pyidaungsu font | Preserve Unicode/Burmese shaping. |
| Vonage SMS | `server/sms/*` adapter | Logging default; Vonage behind env flag. |
| Myanmar/phone/password/profanity utils | `lib/myanmar-numerals.ts`, `lib/phone.ts`, `lib/password.ts`, `server/moderation/*` | Preserve parsing/validation behavior. |

## Phased vertical-slice plan

1. **Architecture & plan** - folder structure, dependencies, mapping, risks. (this document)
2. **Database foundation** - Prisma schema for all entities/enums mapped to existing MySQL tables/columns; `env.ts`; `db.ts`; baseline migration strategy.
3. **Core/auth/utilities** - JWT/cookies, guards, middleware, ApiError wrapper, Myanmar/phone/password/profanity utilities, auth routes.
4. **Farm/Batch/DailyLog** - first domain slice; preserve transaction/lock behavior.
5. **Medicine/Alarms/Notifications** - schedules/tasks/push/SMS and cron parity.
6. **Estimation/Expense/Profit/Variance** - calculations, snapshots, voucher/report outputs.
7. **Marketplace/Orders** - posts/requests/offers/orders with transactional stock/payment rules.
8. **Payments/Licenses/Premium/Admin config** - review flows, side effects, licence gates.
9. **Admin/Analytics/Reports/Logs** - dashboards, audit PDF, moderation/admin tools.
10. **Chat/GroupChat/Chatbot** - realtime service + adapters + UI.
11. **Hardening/cutover** - contract tests, data baseline, Docker, performance, decommission.

## Key risks / non-1:1 areas

- **Transactions/locks:** preserve Spring `@Transactional` and pessimistic-lock races (`farm` next-batch, licence capacity, order/payment flows) using Prisma `$transaction` + `SELECT ... FOR UPDATE`.
- **Cron/watchdog:** `DailyRolloverWatchdog` and `@Scheduled` require a long-lived worker; serverless needs secured cron endpoints. Keep jobs idempotent.
- **WebSockets/STOMP:** not serverless-native; use dedicated realtime service (Socket.IO/ws) with JWT connect auth and same authorization rules.
- **Local uploads:** ephemeral on serverless; use S3-compatible storage in prod while keeping `/uploads/` URL contract.
- **Schema drift:** do not use destructive schema sync; baseline Prisma against existing MySQL schema/migrations.
- **Auth parity:** preserve per-area cookies, path-bound cookie selection, DB re-resolve per request, 401/403 JSON for `/api/*` and redirects for pages.
- **Myanmar/Unicode:** preserve Myanmar numeral parsing/formatting and Pyidaungsu font shaping in PDFs/vouchers.
- **API parity:** keep JSON field names and HTTP status codes stable (`ApiError` shape: `timestamp`, `status`, `error`, `message`).

## Confirmation needed before Phase 2

1. Use **Prisma + MySQL** and keep the existing `boiler_db` / table names?
2. Deploy target: **long-lived Node** (web + worker + realtime, simplest parity) or **Vercel/serverless** (split worker/realtime/storage)?
3. Migration mode: **API-first** (keep JSP UI temporarily) or **API + React pages** per slice?

Recommended default: **Prisma + existing MySQL, long-lived Node deployment, API-first then UI per slice**.
