<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5a3f1b,100:d4a017&height=140&section=header&text=About%20The%20Project&fontSize=42&fontColor=ffffff&desc=Broiler%20Farming%20System%20v1.1%20%E2%80%A2%20Domain%20%26%20Architecture&descAlignY=72&descSize=15" width="100%" alt="About" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&duration=2600&pause=900&color=D4A017&center=true&vCenter=true&width=760&lines=Farm+Ops+%2B+Marketplace+%2B+Admin+in+one+platform;Same+features%2C+modern+Next.js+v1.1+remake;Mobile-first+for+farmers%2C+guests%2C+and+admins" alt="typing" />

</div>

> **Docs:** [README](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

# Broiler Farming System

Broiler Farming System is a full-stack web platform for managing broiler (meat chicken) farm operations and a marketplace for poultry products. It covers daily farm tracking, batch lifecycle, medicine alarms, cost/profit estimation, licenses, payments, marketplace orders, chat, notifications, and admin operations.

> **v1.1 update:** the active remake is in [
extjs/](./nextjs) (Next.js + TypeScript + Prisma + MySQL), responsive for all devices. The original Java Spring Boot project remains as a backup/reference.

## 1) Project Purpose

This system is designed to solve common problems in broiler farm operations:

- tracking farm/batch production data in one place
- reducing mistakes in feed/medicine/expense records
- monitoring health and daily performance (mortality, weight, FCR)
- estimating cost, revenue, and profit before/after selling
- connecting farmers and buyers through a controlled marketplace
- giving admins tools to verify users, licenses, payments, and reports

## 2) Main User Roles

### Farmer
- manages farms and batches
- records daily logs (mortality, feed, water, weight)
- tracks inventory and expenses
- uses estimation and profit reports
- creates sales posts and handles buyer requests/orders
- submits license/payment requests
- chats with buyers/admin

### Guest (Buyer/General User)
- browses marketplace and product posts
- creates buy requests
- places orders and uploads payment slips
- chats with sellers
- can request account upgrade to farmer role

### Admin
- manages users (roles, warnings, bans, appeals)
- reviews licenses and payments
- reviews marketplace posts and moderation reports
- manages system configurations (fees, channels, etc.)
- views analytics, logs, and operational reports

## 3) Core Features

### Farm & Batch Management
- create/update farms
- start and manage broiler batches
- track batch status (PLANNED, ACTIVE, COMPLETED)
- auto-calculate key metrics (age, mortality totals, remaining chickens)

### Daily Operations
- daily log entry per batch
- feed/water/mortality/weight tracking
- inventory usage and stock management
- expense tracking by category

### Health & Medicine
- medicine schedule/alarm configuration
- task-based medication tracking
- notification/reminder support

### Estimation & Profit
- feed/medicine/cost estimation
- batch variance and performance reports
- profit calculation (actual vs estimated)

### Marketplace
- sales posts by farmers
- buy requests by guests
- order workflow with payment slip upload
- multi-slip order payment support
- seller/buyer order tracking

### Licensing & Payment
- license submit/review/renew flow
- farm capacity/license validation
- payment transaction review (approve/reject)
- posting extension and related payment handling

### Communication
- direct chat (farmer/guest/admin)
- group chat support
- in-app notifications
- optional push/SMS integrations

### Admin & Security
- role-based access control
- admin dashboards and reports
- audit/system logs
- rate limiting and profanity filtering

## 4) Technology Stack

## v1.1 (Active)
- Next.js 15 (App Router), React 19, TypeScript (strict)
- Tailwind CSS (mobile-first responsive)
- Prisma ORM + MySQL 8.0.46 (oiler_db, 50-table exact schema)
- Auth: JWT (jose) + bcryptjs + HTTP-only cookies
- Long-lived Node: web + scripts/worker.ts + scripts/realtime.ts

## v1.0 (Backup reference)
- Java 21, Spring Boot 4.1.0, Spring MVC/Security/Data JPA, Thymeleaf/JSP, MySQL 8.0.46, Maven.

## 5) Project Structure (High Level)

`	ext
src/main/java/com/poultry/broiler_farming_system
├─ controller/      # web + API endpoints
├─ service/         # business logic
├─ repository/      # JPA repositories
├─ entity/          # database entities
├─ dto/             # request/response models
├─ security/        # auth/JWT/security config
├─ config/          # app configuration
└─ util/            # helpers (phone, Myanmar numbers, etc.)

src/main/resources
├─ db/migration/    # SQL migration files
├─ templates/       # Thymeleaf/JSP pages
├─ static/          # css/js/images
└─ application.properties
`

## 6) How the System Works (Simple Flow)

1. User registers/logs in (farmer or guest).
2. Farmer sets up farm and creates a batch.
3. Farmer records daily operations (logs, inventory, expenses).
4. System calculates summaries, alerts, and estimations.
5. Farmer posts products; guest creates orders/buy requests.
6. Payments/licenses are submitted and reviewed by admin.
7. Admin monitors platform health, users, and compliance.

## 7) Current Status

This repository is actively used and includes:
- full farm workflow features
- marketplace + order/payment flow
- admin review/management modules
- MySQL migration scripts for schema evolution
- **v1.1 Next.js remake (active):** full 50-table Prisma schema, auth/core utility parity, responsive dashboard shells, long-lived Node worker/realtime design. Feature modules are being ported slice-by-slice (see [change.md](./change.md)).

## 8) Notes

- The project contains both legacy and modernized parts (JSP/Thymeleaf mixed in some areas) and is being improved incrementally.
- For local setup and run commands, see **[Run With Next JS.md](./Run%20With%20Next%20JS.md)** (v1.1) or [How To Run.md](./How%20To%20Run.md) (legacy Java backup).

<div align="center">
<img src="https://capsule-render.vercel.app/api?type=rect&color=0:5a3f1b,100:d4a017&height=40&section=footer" width="100%" alt="footer" />
</div>
