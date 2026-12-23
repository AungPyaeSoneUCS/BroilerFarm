<div align="center">

# 🐔 Broiler Farming System

**A full-stack platform for broiler farm operations, marketplace trading, and admin management.**

Built with Java 21 + Spring Boot 4.1 · MySQL · JWT Auth · WebSocket Chat

</div>

---

## Overview

Broiler Farming System is a role-based web platform that helps poultry stakeholders manage the full lifecycle of broiler farming and trading. It combines farm operations, medication/estimation tools, marketplace workflows, licensing, payments, notifications, and admin controls in one system.

> 📌 Planning note: the Spring Boot -> Next.js migration plan is documented in [`change.md`](./change.md).

## ✨ Key Features

| Area | What it supports |
|---|---|
| **Public Portal** | Home, breeds, articles/knowledge guide, FAQ, login/register |
| **Auth & Roles** | JWT auth, role-specific cookies, `ADMIN` / `PAID` / `FREE` roles, `FARMER` / `GUEST` accounts |
| **Farm Operations** | Farms, sequential batches, daily logs, inventory, expenses, live-stock tracking |
| **Health & Medicine** | Medication schedules/tasks, alarms, medicine estimation/config |
| **Estimation & Profit** | Cost estimation, variance, profit calculation, voucher/report outputs |
| **Marketplace** | Sales posts, buy requests, offers, orders, multi-slip payment proof |
| **Licensing** | License submit/review/renew/resubmit/capacity-change with history |
| **Payments** | Payment channels, premium/post-fee tiers, transaction review/approval |
| **Communication** | STOMP WebSocket chat (P2P + group), in-app notifications, push/SMS hooks |
| **Admin & Moderation** | User/content/payment/license management, feedback/appeals/warnings, audit reports |

## 🧱 Tech Stack

```text
Backend      Spring Boot 4.1.0 (Java 21), Spring MVC, Spring Security
Auth         JWT (jjwt), HTTP-only role cookies, BCrypt
Database     MySQL 8 + Spring Data JPA / Hibernate
Realtime     Spring WebSocket / STOMP (/ws)
Views        JSP/JSTL + Thymeleaf + static JS/CSS
Validation   Jakarta Bean Validation + custom validators
PDF          Thymeleaf + openhtmltopdf
Storage      Local uploads (/uploads/**)
SMS          Vonage (profile/config controlled)
Build        Maven (mvnw / mvnw.cmd)
```

## 📁 Project Structure

```text
broiler-farming-system/
├─ src/main/java/com/poultry/broiler_farming_system/
│  ├─ config/          # Security, web, Jackson, scheduling, bootstraps
│  ├─ controller/      # REST + page controllers (admin/farmer/guest/public)
│  ├─ dto/             # Request/response DTOs by domain
│  ├─ entity/          # JPA entities + enums
│  ├─ exception/       # Custom exceptions + GlobalExceptionHandler
│  ├─ repository/      # Spring Data repositories
│  ├─ scheduling/      # Cron/watchdog/startup catch-up jobs
│  ├─ security/        # JWT service/filter/principal/handlers
│  ├─ service/         # Business logic (service + impl per domain)
│  ├─ util/            # Myanmar number, phone, password utilities
│  └─ validation/      # Custom validation annotations/validators
├─ src/main/resources/
│  ├─ application.properties
│  ├─ db/migration/    # SQL migrations
│  ├─ moderation/      # profanity word lists (en/my)
│  ├─ static/          # admin/farmer/guest/public/shared assets
│  └─ templates/       # Thymeleaf site/report templates
├─ src/main/webapp/WEB-INF/jsp/   # JSP views
├─ src/test/java/...              # Unit/service/config/scheduling tests
├─ uploads/                       # Runtime uploaded files
├─ change.md                      # Migration plan (Spring Boot -> Next.js)
└─ ABOUT_PROJECT.md               # Detailed project explanation
```

## 🗄️ Database Design (High Level)

**Database:** MySQL `boiler_db` (default local config: `localhost:3305`)

### Core domains

| Domain | Main entities |
|---|---|
| Users & access | `User`, `UserWarning`, `Appeal`, `UserPaymentMethod` |
| Farm operations | `Farm`, `Batch`, `DailyLog`, `InventoryItem`, `BatchExpense`, `BatchManureRevenue`, `OfflineSale` |
| Medicine | `BatchAlarm`, `MedicationTaskLog`, `MedicineScheduleAck`, `EstimationMedicineConfig` |
| Estimation | `EstimationBaseConfig`, `EstimationBatchFeedPrice`, `EstimationBatchMedicinePrice` |
| Marketplace | `SalesPost`, `BuyRequest`, `BuyRequestOffer`, `MarketplaceOrder`, `MarketplaceOrderPaymentSlip` |
| Licensing | `License`, `LicenseRenewalRequest`, `LicenseCapacityChangeRequest`, `LicenseHistory` |
| Payments/config | `PaymentChannel`, `PaymentTransaction`, `PostFeePackage`, `PremiumFeeTier`, `SystemConfiguration` |
| Content/support | `BreedFamily`, `Breed`, `ArticleCategory`, `KnowledgePost`, `KnowledgePostImage/Document`, `Faq`, `FeedbackTicket` |
| Communication | `ChatMessage`, `GroupChat`, `GroupChatMember`, `GroupChatMessage`, `Notification` |

### Key relationships

- `User (FARMER)` 1 ── * `Farm`
- `Farm` 1 ── * `Batch` (sequential runs per farm)
- `License` 1 ── * `Farm` (registered capacity/allocation)
- `Batch` * ── 1 `License` (snapshot at placement for audit)
- `Batch` 1 ── * `DailyLog / InventoryItem / BatchExpense / BatchAlarm / PaymentTransaction`
- `BatchAlarm` 1 ── * `MedicationTaskLog`
- `SalesPost` 1 ── * `MarketplaceOrder`
- `BuyRequest` 1 ── * `BuyRequestOffer`
- `MarketplaceOrder` 1 ── * `MarketplaceOrderPaymentSlip`
- `GroupChat` * ── * `User` via `GroupChatMember`

### Important enums

`AccountType` (`GUEST`,`FARMER`) · `UserRole` (`FREE`,`PAID`,`ADMIN`) · `BatchStatus` (`ACTIVE`,`COMPLETED`,`CANCELLED`) · `OrderStatus` (`PENDING`,`ACCEPTED`,`REJECTED`) · `PaymentStatus` (`PENDING`,`APPROVED`,`REJECTED`) · `LicenseStatus` · `MedicationTaskStatus` · `NotificationType` · `PriceUnit` · `WeightUnit`

## 🔐 Auth & API Behavior

- **Login/Register:** `/api/v1/auth/login`, `/api/v1/auth/register`, `/api/v1/auth/logout`
- **API auth:** `Authorization: Bearer <JWT>`
- **Page auth cookies:** `admin_auth_token`, `farmer_auth_token`, `guest_auth_token` (path/area scoped usage)
- **Security rule split:** `/api/**` returns JSON 401/403; protected pages redirect to area login.
- **Error response shape:**

```json
{
  "timestamp": "2026-05-08T00:00:00",
  "status": 400,
  "error": "Bad Request",
  "message": "..."
}
```

## ⚙️ Configuration

Main config: `src/main/resources/application.properties`

| Key | Purpose |
|---|---|
| `server.port` | App port (default `8083`) |
| `spring.datasource.*` | MySQL connection (`boiler_db`) |
| `app.jwt.secret` / `app.jwt.expiration-ms` | JWT signing + expiry |
| `app.opaque-id.secret` | Opaque ID encoding for admin URLs |
| `app.admin.*` | Bootstrap admin account |
| `app.upload.dir` | Local upload directory (`uploads`) |
| `app.sms.vonage.*` | SMS provider settings (`sms-live` profile) |
| `app.daily-rollover.*` | Date rollover watchdog settings |

> For real deployments, override secrets and default admin credentials with environment variables.

## 🚀 Run Locally

### Prerequisites
- Java 21
- MySQL 8+
- Maven or included wrapper

### 1) Configure database
Create `boiler_db` in MySQL and update datasource settings if needed.

Default local values:
```text
jdbc:mysql://localhost:3305/boiler_db
username=root
password=root
```

### 2) Set secrets (recommended)
```powershell
$env:JWT_SECRET="replace-with-strong-secret"
$env:OPAQUE_ID_SECRET="replace-with-strong-secret"
$env:ADMIN_BOOTSTRAP_PASSWORD="ChangeMe123!"
```

### 3) Start the application
```powershell
.\mvnw.cmd spring-boot:run
```

Or build and run:
```powershell
.\mvnw.cmd clean package
java -jar target\broiler-farming-system-0.0.1-SNAPSHOT.jar
```

Open: `http://localhost:8083`

## 🧪 Tests

```powershell
.\mvnw.cmd test
```

Tests cover auth validation, batch/farm rules, marketplace/payment logic, scheduling, medicine/notification behavior, moderation, Myanmar numeral handling, and utilities.

## 📚 Related Docs

- [`ABOUT_PROJECT.md`](./ABOUT_PROJECT.md) — detailed project explanation
- [`change.md`](./change.md) — Spring Boot to Next.js migration plan
