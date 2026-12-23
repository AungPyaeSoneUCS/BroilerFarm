# Broiler Farming System

A full-stack **broiler farm management and marketplace platform** built with Java 21 and Spring Boot. The system supports farm/batch operations, medicine and daily-log tracking, cost/profit estimation, marketplace trading, licensing, payments, notifications, chat, moderation, and admin management.

> Migration planning note: see [`change.md`](./change.md) for the Spring Boot -> Next.js (App Router + TypeScript) migration plan.

## What the system includes

### 1. Public site
- Public pages: home, breeds, articles/knowledge guide, FAQ, login, register.
- Public read APIs for breeds, breed families, knowledge posts, article categories, and FAQs.
- Server-rendered pages (JSP/Thymeleaf) with static JS/CSS assets.

### 2. Authentication & users
- Registration and login APIs (`/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/logout`).
- JWT-based authentication.
- API clients use `Authorization: Bearer <token>`.
- Browser page areas also receive role-specific HTTP-only cookies:
  - `admin_auth_token`
  - `farmer_auth_token`
  - `guest_auth_token`
- Role/account model:
  - `UserRole`: `FREE`, `PAID`, `ADMIN`
  - `AccountType`: `GUEST`, `FARMER`
- Banned/role changes are enforced by re-resolving the user from DB on authenticated requests.
- Admin bootstrap is configurable via `application.properties`.

### 3. Farmer/farm operations
- Farm management (create farm, list farms, active farms, live stock, start next batch).
- Batch lifecycle: create/start/stop batches (`ACTIVE`, `COMPLETED`, `CANCELLED`).
- Daily logs, inventory, expenses, manure revenue/offline sale related records.
- Medicine schedule/medication task tracking and estimation support.
- Estimation, variance, and profit calculation/reporting.

### 4. Marketplace
- Sellers (farmers) can create sales posts.
- Buyers (guests) can create buy requests and place orders.
- Buy-request offers support farmer-to-buyer negotiation flow.
- Orders support payment slip uploads (including multi-slip flow for large transfers).
- Order status flow includes pending/accepted/rejected handling.

### 5. Licensing & payments
- Farmer license submission, review, renewal, and capacity-change requests.
- License history tracking for auditability.
- Payment channels, premium/post-fee tiers, and payment transactions.
- Admin review/approval flows for licenses and payments.

### 6. Communication & notifications
- P2P chat and group chat over STOMP WebSocket (`/ws`).
- In-app notifications and push-notification related assets (`manifest.json`, service worker).
- SMS integration via Vonage (live mode controlled by profile/config).

### 7. Admin & moderation
- Admin dashboards/pages for users, posts, licenses, payments, locations, feedback, logs, content, and settings.
- Content moderation/profanity filtering (English/Myanmar word lists).
- Feedback tickets, warnings, appeals, and audit/report generation.

### 8. Reports & files
- PDF audit reports (Thymeleaf templates + openhtmltopdf).
- Local file uploads stored under `uploads/` and served via `/uploads/**`.
- Supported uploads include profile photos, licenses, post images, payment slips, knowledge-post media, etc.

## Tech stack

- **Language:** Java 21
- **Framework:** Spring Boot 4.1.0
- **Web:** Spring MVC, JSP/JSTL, Thymeleaf
- **Security:** Spring Security, JWT (`jjwt`)
- **Data:** Spring Data JPA, Hibernate, MySQL
- **Realtime:** Spring WebSocket/STOMP
- **Validation:** Jakarta Bean Validation + custom validators
- **PDF:** Thymeleaf + openhtmltopdf
- **Build:** Maven (`mvnw`, `mvnw.cmd`)
- **Other:** Lombok, Vonage SMS integration, local file storage

## Project structure

```text
broiler-farming-system/
├─ pom.xml
├─ mvnw / mvnw.cmd
├─ Dockerfile
├─ change.md
├─ README.md
├─ src/
│  ├─ main/
│  │  ├─ java/com/poultry/broiler_farming_system/
│  │  │  ├─ BroilerFarmingSystemApplication.java
│  │  │  ├─ config/                 # Security, web, jackson, scheduling, bootstrap configs
│  │  │  ├─ controller/             # REST + view controllers (admin/farmer/guest/public APIs/pages)
│  │  │  ├─ dto/                    # Request/response DTOs by domain
│  │  │  ├─ entity/                 # JPA entities
│  │  │  │  └─ enums/               # Domain enums (status/type/role)
│  │  │  ├─ exception/              # Custom exceptions + GlobalExceptionHandler
│  │  │  ├─ repository/             # Spring Data JPA repositories
│  │  │  ├─ scheduling/             # Cron/watchdog/startup catch-up jobs
│  │  │  ├─ security/               # JWT service/filter/principal/entry points/handlers
│  │  │  ├─ service/                # Business logic by domain (service + impl)
│  │  │  ├─ util/                   # Myanmar numbers, password/phone utilities
│  │  │  └─ validation/             # Custom validators/annotations
│  │  ├─ resources/
│  │  │  ├─ application.properties
│  │  │  ├─ db/migration/           # SQL migration scripts
│  │  │  ├─ moderation/             # profanity-en.txt, profanity-my.txt
│  │  │  ├─ static/                 # admin/farmer/guest/public/shared assets, images, PWA files
│  │  │  └─ templates/              # Thymeleaf site/report templates
│  │  └─ webapp/WEB-INF/jsp/        # JSP views (admin/farmer/guest/public)
│  └─ test/java/com/poultry/broiler_farming_system/
│     ├─ config/
│     ├─ dto/
│     ├─ scheduling/
│     ├─ service/
│     └─ util/
└─ uploads/                         # Runtime uploaded files (local storage)
```

## Database design

The application uses MySQL (`boiler_db`) with JPA entities and SQL migrations in `src/main/resources/db/migration/`.

### Main entities / tables

| Area | Main entities (tables) |
|---|---|
| Users & access | `User` (`users`), `UserWarning`, `Appeal`, `UserPaymentMethod` |
| Farm core | `Farm` (`farms`), `Batch` (`batches`), `DailyLog`, `InventoryItem`, `BatchExpense`, `BatchManureRevenue`, `OfflineSale` |
| Medicine | `BatchAlarm`, `MedicationTaskLog`, `MedicineScheduleAck`, `EstimationMedicineConfig` |
| Estimation/pricing | `EstimationBaseConfig`, `EstimationBatchFeedPrice`, `EstimationBatchMedicinePrice` |
| Marketplace | `SalesPost`, `BuyRequest`, `BuyRequestOffer`, `MarketplaceOrder`, `MarketplaceOrderPaymentSlip` |
| License | `License`, `LicenseRenewalRequest`, `LicenseCapacityChangeRequest`, `LicenseHistory` |
| Payments/config | `PaymentChannel`, `PaymentTransaction`, `PostFeePackage`, `PremiumFeeTier`, `SystemConfiguration` |
| Content/support | `BreedFamily`, `Breed`, `ArticleCategory`, `KnowledgePost`, `KnowledgePostImage`, `KnowledgePostDocument`, `Faq`, `FeedbackTicket` |
| Communication | `ChatMessage`, `GroupChat`, `GroupChatMember`, `GroupChatMessage`, `Notification` |

### Key relationships

- **User -> Farm (1:N):** a farmer owns farms.
- **Farm -> Batch (1:N):** a farm runs sequential batches.
- **User/Farmer -> Batch (1:N):** batch also keeps farmer ownership.
- **License -> Farm (1:N):** a farm is registered under a license (capacity/allocation rules apply).
- **Batch -> License (N:1, snapshot):** batch stores the license in force when placed (audit trail; not a sell gate).
- **Batch -> DailyLog / InventoryItem / BatchExpense / BatchAlarm / PaymentTransaction (1:N):** operational and financial records per batch.
- **BatchAlarm -> MedicationTaskLog (1:N):** generated medication tasks per alarm/day.
- **SalesPost -> MarketplaceOrder (1:N):** buyer order placed against a sales post.
- **BuyRequest -> BuyRequestOffer (1:N):** offers made for a buyer demand post.
- **BuyRequestOffer -> MarketplaceOrder (1:N/related):** accepted offer can become an order flow.
- **MarketplaceOrder -> MarketplaceOrderPaymentSlip (1:N):** supports multiple transfer slips per order.
- **User -> PaymentTransaction / Notifications / Chat / Feedback / Licenses etc. (1:N):** user-centered audit and activity records.
- **GroupChat <-> User (N:N via GroupChatMember):** group membership with read tracking.

### Important enums

- `AccountType`: `GUEST`, `FARMER`
- `UserRole`: `FREE`, `PAID`, `ADMIN`
- `BatchStatus`: `ACTIVE`, `COMPLETED`, `CANCELLED`
- `OrderStatus`: `PENDING`, `ACCEPTED`, `REJECTED`
- `PaymentStatus`: `PENDING`, `APPROVED`, `REJECTED`
- `LicenseStatus`, `PostStatus`, `DemandStatus`, `OfferStatus`, `TicketStatus`, `AppealStatus`, `RequestStatus`
- `MedicationTaskStatus`, `NotificationType`, `PaymentMethod`, `PaymentType`, `PriceUnit`, `WeightUnit`, `BreedStatus`

### Migration scripts

SQL migrations are stored in `src/main/resources/db/migration/` (examples):
- `license_management.sql`, `license_address_and_resubmit.sql`
- `marketplace_orders.sql`, `marketplace_order_payment_slips.sql`, `offer_quote_fields_and_offer_orders.sql`
- `post_fee_packages_and_system_logs.sql`, `payment_transaction_last6.sql`
- `quartz_schema_mysql_innodb.sql`
- batch/expense/revenue/medicine-related schema adjustments

## Business rules (notable)

- **Ownership checks:** farm/batch operations verify caller ownership (admin bypass where allowed).
- **Batch start gates:** batch must be owned, not started, admin-approved, active, and pass license/capacity checks.
- **License audit snapshot:** batch stores the license used at placement; sell flow should not retroactively block already-placed flocks based on later license state.
- **Transactional/race-sensitive areas:** next-batch creation, payment review side effects, order placement/acceptance, and capacity checks require transaction/locking care.
- **Error contract:** API errors are normalized by `GlobalExceptionHandler` into:

```json
{
  "timestamp": "...",
  "status": 400,
  "error": "Bad Request",
  "message": "..."
}
```

## Configuration

Main config: `src/main/resources/application.properties`.

Important settings:
- `server.port=8083`
- `spring.datasource.url=jdbc:mysql://localhost:3305/boiler_db...`
- `spring.datasource.username` / `spring.datasource.password`
- `app.jwt.secret`, `app.jwt.expiration-ms`
- `app.opaque-id.secret`
- `app.admin.bootstrap-enabled` and default admin credentials
- `app.upload.dir=uploads`
- multipart limits (`10MB` file, `55MB` request)
- SMS/Vonage settings (`app.sms.vonage.*`, profile `sms-live`)
- scheduler/watchdog settings (`app.daily-rollover.*`, startup catch-up)

For real deployments, override secrets and admin defaults with environment variables / secret manager values.

## Run locally (Spring Boot)

### Prerequisites
- Java 21
- MySQL 8+
- Maven (or use included wrapper)

### 1. Create/configure database
Create a MySQL database named `boiler_db` (or update the datasource URL).

Default local config expects:
- host: `localhost`
- port: `3305`
- db: `boiler_db`
- username: `root`
- password: `root`

### 2. Configure environment (recommended)
Set sensitive values via environment variables:

```powershell
$env:JWT_SECRET="replace-with-strong-secret"
$env:OPAQUE_ID_SECRET="replace-with-strong-secret"
$env:ADMIN_BOOTSTRAP_PASSWORD="ChangeMe123!"
```

### 3. Start the app

```powershell
.\mvnw.cmd spring-boot:run
```

Or build a jar:

```powershell
.\mvnw.cmd clean package
java -jar target\broiler-farming-system-0.0.1-SNAPSHOT.jar
```

App default URL: `http://localhost:8083`

## Main routes

### Web pages
- `/` - public home
- `/login`, `/register` - public auth pages
- `/admin/login` and `/admin/**` - admin pages
- `/farmer/**` - farmer pages
- `/guest/**` - guest pages

### API
- `/api/v1/auth/**` - authentication
- `/api/v1/farms/**`, `/api/v1/batches/**` - farm/batch management
- `/api/v1/marketplace-orders/**`, `/api/v1/sales-posts/**`, `/api/v1/buy-requests/**` - marketplace
- `/api/v1/licenses/**` - license flows
- `/api/v1/payment-transactions/**` - payments
- `/api/v1/admin/**` - admin operations
- `/ws` - STOMP WebSocket endpoint

## Tests

Run tests with:

```powershell
.\mvnw.cmd test
```

Existing tests cover areas such as auth validation, batch/farm services, marketplace rules, scheduling, medicine/notification behavior, moderation, Myanmar numeral handling, and utility validation.

## Notes for migration

- This repository currently contains the **legacy Spring Boot implementation**.
- The Next.js migration plan and architecture mapping are documented in [`change.md`](./change.md).
- When migrating, preserve API contracts, auth/cookie behavior, transaction boundaries, and Burmese/Myanmar text handling.
