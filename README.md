<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:134e2a,45:1f7a45,100:7fdca4&height=240&section=header&text=Broiler%20Farming%20System&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=34&desc=Next.js%20Root%20Remake%20%E2%80%A2%20Legacy-Exact%20UI%20%E2%80%A2%20MySQL%20%2B%20Prisma&descAlignY=56&descSize=16" width="100%" alt="Broiler Farming System header" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&duration=2600&pause=900&color=2E8B57&center=true&vCenter=true&width=980&lines=Same+Legacy+Design%2C+Fonts%2C+Styles+and+Pages;Next.js+15+%2B+TypeScript+%2B+Prisma+%2B+MySQL;Root-level+App+Router+Migration+from+Spring+Boot+%2F+JSP;Farmer+%E2%80%A2+Guest+%E2%80%A2+Admin+%E2%80%A2+Marketplace" alt="Typing SVG" />

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/🏠_Home-134e2a?style=for-the-badge" alt="Home" /></a>
  <a href="./Run%20With%20Next%20JS.md"><img src="https://img.shields.io/badge/🚀_Run_Next.js-1f7a45?style=for-the-badge" alt="Run" /></a>
  <a href="./Database.md"><img src="https://img.shields.io/badge/🗄️_Database-0b5c8a?style=for-the-badge" alt="Database" /></a>
  <a href="./ABOUT_PROJECT.md"><img src="https://img.shields.io/badge/📘_About-8a5a1f?style=for-the-badge" alt="About" /></a>
  <a href="./change.md"><img src="https://img.shields.io/badge/🧭_Migration-5a3f8a?style=for-the-badge" alt="Migration" /></a>
  <a href="./How%20To%20Run.md"><img src="https://img.shields.io/badge/🕰️_Legacy_Run-7a3b2e?style=for-the-badge" alt="Legacy" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/UI-Legacy%20Exact-F4A261?style=flat-square" alt="Legacy UI" />
</p>

</div>

> **Docs navbar:** [Home](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md) · [HELP](./HELP.md)

## What changed (latest root migration)

This repository was migrated so the **Next.js app lives at the repo root** (no `nextjs/` app folder). The old Spring Boot/JSP app was replaced as the active app, while the original Java source is preserved locally as an ignored reference (`legacy-java/`) and the original UI source as `old-design-of-code/` (ignored).

### Delivered in this migration
- ✅ Root-level Next.js 15 App Router app (`src/app`, `package.json`, `prisma/`, `scripts/`).
- ✅ Legacy design preserved: same fonts, colors, CSS, JS, images, icons, page structure, Burmese copy.
- ✅ Static assets copied verbatim into `public/` from the old `static/` tree.
- ✅ Public/auth/dashboard pages ported to TSX with original markup/classes/IDs/script order.
- ✅ Legacy URL redirects added in `next.config.mjs`.
- ✅ Auth API parity (`/api/v1/auth/login|register|logout`) + core read/write APIs used by legacy JS.
- ✅ Compatibility fallback for not-yet-ported legacy `/api/v1/*` endpoints (safe JSON defaults / JSON 501).
- ✅ `npm run build` passes.

## Modern project structure

```text
broiler-farming-system/                  # Next.js app (root)
├─ src/
│  ├─ app/
│  │  ├─ (home)/page.tsx                 # legacy home page (exact structure)
│  │  ├─ (site)/                         # /breeds /articles /faq /guide
│  │  ├─ (auth)/                         # /login /register
│  │  ├─ (dashboard)/                    # /farmer/* /guest/* /admin/*
│  │  ├─ (voucher)/                      # printable estimation voucher
│  │  ├─ api/internal/cron/[job]/        # secured cron fallback
│  │  └─ api/v1/                         # legacy-compatible API routes
│  ├─ components/                        # HeadLinks, LegacyScripts, SiteChrome
│  ├─ lib/                               # env, http errors, myanmar numerals, phone/password
│  ├─ middleware.ts                      # /admin /farmer /guest page guards
│  └─ server/
│     ├─ api/                            # dto + http helpers (legacy JSON shapes)
│     ├─ auth/                           # JWT/cookies/session (DB re-resolve)
│     ├─ db/prisma.ts
│     ├─ moderation/
│     └─ services/
├─ public/                               # VERBATIM legacy assets (css/js/images/icons/fonts refs)
│  ├─ public_assets/  shared/  admin/  farmer/  guest/
│  └─ uploads/logo/                      # required logo assets
├─ prisma/schema.prisma                  # 50-model MySQL schema (legacy parity)
├─ scripts/
│  ├─ worker.ts                          # long-lived cron/watchdog sidecar
│  ├─ realtime.ts                        # Socket.IO realtime sidecar
│  └─ convert-old-ui.mjs                 # JSP/JSPF -> TSX converter used for migration
├─ .env.example
├─ next.config.mjs
├─ package.json
├─ Database.md / Run With Next JS.md / ABOUT_PROJECT.md / change.md
├─ old-design-of-code/                   # local ignored reference (original UI source)
└─ legacy-java/                          # local ignored reference (original Spring Boot app)
```

## What is used

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router), React 19 |
| Language | TypeScript (strict) |
| Styling/UI | Legacy CSS/Bootstrap/Bootstrap Icons/fonts preserved exactly (plus project styles) |
| Database | MySQL 8.0 (`boiler_db`) |
| ORM | Prisma (`prisma/schema.prisma`) |
| Auth | JWT (`jose`) + `bcryptjs`, per-area HTTP-only cookies + Bearer support |
| Validation/utilities | Zod, Myanmar numeral/phone/password helpers |
| Runtime jobs | `scripts/worker.ts` (cron/watchdog), `scripts/realtime.ts` (Socket.IO) |
| Legacy parity | `src/server/api/http.ts` + `dto.ts`, legacy JS contract kept |

## How to build

```powershell
npm install
Copy-Item .env.example .env   # edit DATABASE_URL / JWT_SECRET
npx prisma generate
npm run typecheck
npm run build
```

## How to run

```powershell
# 1) configure .env (MySQL must be running; default port 3306)
npm install
npx prisma generate

# 2) web app (default :8083)
npm run dev

# 3) optional sidecars (separate terminals)
npm run worker
npm run realtime
```

Open: `http://localhost:8083`

> Full step-by-step (Windows/MySQL/env/troubleshooting): **[Run With Next JS.md](./Run%20With%20Next%20JS.md)**  
> Database schema/ER diagram: **[Database.md](./Database.md)**

## Notes

- The active app is the **root Next.js app**. Legacy Java/Spring Boot is kept only as local reference (`legacy-java/`, ignored).
- Ported UI is legacy-exact; some business APIs are still being ported. Missing legacy endpoints return safe JSON defaults / JSON 501 instead of crashing the UI.
- Uploaded/runtime data (`uploads/`, `.env`, build outputs) are gitignored; required logo assets are included under `public/uploads/logo/`.

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:7fdca4,50:1f7a45,100:134e2a&height=110&section=footer" width="100%" alt="footer" />
</div>
