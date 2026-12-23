# 🗄️ Database Design (`boiler_db`)

> **Docs:** [README](./README.md) · [Run With Next.js](./Run%20With%20Next%20JS.md) · [Database](./Database.md) · [About Project](./ABOUT_PROJECT.md) · [Migration Plan](./change.md) · [How To Run (legacy)](./How%20To%20Run.md)

> MySQL 8.0.46 · InnoDB · `utf8mb4` / `utf8mb4_0900_ai_ci`  
> Source of truth: [`boiler_db_full.sql`](./boiler_db_full.sql) (and `src/main/resources/db/migration/`)

---

## Overview

| | |
|---|---|
| **Database** | `boiler_db` |
| **Engine / charset** | InnoDB / `utf8mb4` / `utf8mb4_0900_ai_ci` |
| **Tables** | 50 |
| **Enums (Prisma/v1.1)** | 27 |
| **Foreign keys** | 69 |
| **Schema mapping** | [`nextjs/prisma/schema.prisma`](./nextjs/prisma/schema.prisma) (exact column/enum/decimal/bit/datetime parity) |

## Domain map

| Domain | Tables |
|---|---|
| **Users & access** | `users`, `account_upgrade_requests`, `user_warnings`, `appeals`, `user_payment_methods` |
| **Farm core** | `farms`, `batches`, `daily_logs`, `inventory_items`, `batch_expenses`, `batch_manure_revenue`, `offline_sales` |
| **Medicine & health** | `batch_alarms`, `medication_task_logs`, `medicine_schedule_acks`, `diseases` |
| **Estimation** | `estimation_base_config`, `estimation_medicine_config`, `estimation_batch_feed_price`, `estimation_batch_medicine_price` |
| **Marketplace** | `sales_posts`, `buy_requests`, `buy_request_offers`, `marketplace_orders`, `marketplace_order_payment_slips` |
| **Licensing** | `licenses`, `license_renewal_requests`, `license_capacity_change_requests`, `license_history` |
| **Payments & config** | `payment_channels`, `payment_transactions`, `post_fee_packages`, `premium_fee_tiers`, `system_configurations`, `system_logs` |
| **Content & support** | `breed_families`, `breeds`, `article_categories`, `knowledge_posts`, `knowledge_post_images`, `knowledge_post_documents`, `faqs`, `feedback_tickets` |
| **Communication** | `chat_messages`, `group_chats`, `group_chat_members`, `group_chat_messages`, `notifications`, `notification_settings`, `push_subscriptions` |

## Core tables (key columns)

### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK AI | |
| `account_type` | enum(`FARMER`,`GUEST`) | |
| `role` | enum(`ADMIN`,`FREE`,`PAID`) | |
| `username` / `email` | varchar, unique | canonicalized (email lowercased) |
| `phone_number` | varchar(20) | normalized `09` + 9/11 digits |
| `password` | varchar(255) | bcrypt hash |
| `is_banned` / `is_flagged_for_review` / `marketplace_posting_approved` | bit(1) | |
| `preferred_language` | varchar(10) | default `en` |
| `posting_extension_expiry` / `created_date` | datetime(6) | |

### `farms`
`id`, `farmer_id -> users`, `license_id -> licenses` (nullable), `farm_name`, `farm_capacity`, `initial_chicken_count`, `region/district/township/ward_village/address`, `created_date`.

### `batches`
`id`, `farmer_id -> users`, `farm_id -> farms`, `license_id -> licenses` (snapshot), `batch_number` (unique per farm), `batch_name`, `initial_chicken_count`, `cycle_duration_days`, `is_started` bit(1), `start_date` date, `status` enum(`ACTIVE`,`COMPLETED`,`CANCELLED`), `admin_approved_at`, `cost_finalized` bit(1), `created_date`.

### `licenses`
`id`, `farmer_id -> users`, `verified_by -> users`, `license_no` (unique), `capacity`, `issue_date/expiry_date` (date), `status` enum(`ACTIVE`,`EXPIRED`,`PENDING_VERIFICATION`,`REJECTED`,`REVOKED`), `region/address/document_url/rejection_reason`, `version_no`, timestamps.

### Marketplace
- **`sales_posts`**: seller post (`creator_id`, optional `batch_id`), `price/price_unit(PER_BIRD|PER_VISS)`, `quantity`, `average_weight/weight_unit(KG|VISS)`, `status(APPROVED|PENDING|REJECTED)`.
- **`buy_requests`**: buyer demand (`creator_id`), `target_price/quantity/required_date`, `demand_status(OPEN|FULFILLED)`, review `status`.
- **`buy_request_offers`**: farmer offer (`buy_request_id`, `farmer_id`, `batch_id`), quote fields, `status(PENDING|ACCEPTED|DECLINED|WITHDRAWN)`.
- **`marketplace_orders`**: buyer order against post/offer (`buyer_id`, `seller_id`, `sales_post_id`), quantity/price/total snapshot, `status(PENDING|ACCEPTED|REJECTED)`, payment/response flags.
- **`marketplace_order_payment_slips`**: N slips per order (`marketplace_order_id`), screenshot/amount/last6.

### Payments & config
- **`payment_transactions`**: `user_id`, optional `batch_id`, `payment_type(BATCH_REGISTRATION|POSTING_EXTENSION)`, `status(PENDING|APPROVED|REJECTED)`, amount/method/phone/screenshot/last6, reviewer fields.
- **`payment_channels`**, **`post_fee_packages`**, **`premium_fee_tiers`**, **`system_configurations`** (key/value), **`system_logs`**.

### Communication & content
- **`chat_messages`** (sender/receiver, read flag), **`group_chats` / `group_chat_members` (composite PK) / `group_chat_messages`**.
- **`notifications`** (+ `notification_settings`, `push_subscriptions`) with typed `NotificationType`.
- **`knowledge_posts`** (+ images/documents, categories), **`breeds`/`breed_families`**, **`faqs`**, **`feedback_tickets`**.

## Relationships (high level)

```text
User (FARMER) 1──* Farm 1──* Batch
User (FARMER) 1──* License 1──* Farm
Batch *──1 License (placement snapshot, audit)

Batch 1──* DailyLog / InventoryItem / BatchExpense / BatchAlarm / BatchManureRevenue
BatchAlarm 1──* MedicationTaskLog

User (SELLER) 1──* SalesPost 1──* MarketplaceOrder 1──* MarketplaceOrderPaymentSlip
User (BUYER)  1──* BuyRequest 1──* BuyRequestOffer ──> MarketplaceOrder

User 1──* PaymentTransaction / Notification / UserWarning / Appeal
GroupChat *──* User (via group_chat_members) ; GroupChat 1──* GroupChatMessage
```

## Enum values (must remain identical)

| Enum | Values |
|---|---|
| `AccountType` | `FARMER`, `GUEST` |
| `UserRole` | `ADMIN`, `FREE`, `PAID` |
| `BatchStatus` | `ACTIVE`, `CANCELLED`, `COMPLETED` |
| `OrderStatus` | `PENDING`, `ACCEPTED`, `REJECTED` |
| `PostStatus` / `PaymentStatus` | `APPROVED`, `PENDING`, `REJECTED` |
| `DemandStatus` | `OPEN`, `FULFILLED` |
| `OfferStatus` | `PENDING`, `ACCEPTED`, `DECLINED`, `WITHDRAWN` |
| `LicenseStatus` | `ACTIVE`, `EXPIRED`, `PENDING_VERIFICATION`, `REJECTED`, `REVOKED` |
| `RequestStatus` / `AppealStatus` / `TicketStatus` | see schema (`PENDING/APPROVED/REJECTED/...`) |
| `PriceUnit` | `PER_BIRD`, `PER_VISS` |
| `WeightUnit` | `KG`, `VISS` |
| `PaymentType` | `BATCH_REGISTRATION`, `POSTING_EXTENSION` |
| `NotificationType` | (25 values — see `schema.prisma`) |

## Integrity & migration notes

- **Compatibility-first:** Prisma schema uses `@map/@@map` to keep existing names; no destructive reset on `boiler_db`.
- **Types preserved:** `bit(1)`→Boolean, `decimal(p,s)` exact precision, `datetime(6)` timestamps, MySQL enums as string enums.
- **Concurrency hotspots (keep transactional):** next-batch number (`uk_batches_farm_number` + row lock), license capacity allocation, order placement/accept/reject, payment review side effects.
- **Audit/snapshots:** `batches.license_id` is a placement snapshot; `marketplace_orders` stores buyer/seller/price snapshots.
- **Baseline:** `npx prisma validate && npx prisma generate`; for existing DB use `prisma migrate resolve` (not `db push`).

## Related docs

- [README.md](./README.md) — project overview
- [ABOUT_PROJECT.md](./ABOUT_PROJECT.md) — domain & architecture
- [Run With Next JS.md](./Run%20With%20Next%20JS.md) — run the Next.js v1.1 app
- [change.md](./change.md) — migration plan

