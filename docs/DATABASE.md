# Taski database schema

The canonical schema is [`prisma/schema.prisma`](../prisma/schema.prisma). The first production migration is [`prisma/migrations/20260923000000_init/migration.sql`](../prisma/migrations/20260923000000_init/migration.sql).

## Models

| Model | Purpose |
| --- | --- |
| `User` | Account identity, role, location, and session ownership |
| `ProviderProfile` | Public business profile, ranking, rating, verification, and portfolio |
| `Category` | Localized service taxonomy |
| `Service` | Provider offer, price, duration, and category |
| `ServiceImage` | Ordered service imagery |
| `Availability` | Recurring weekly availability in an IANA timezone |
| `Booking` | Customer/provider appointment, money snapshot, and status |
| `Review` | One review per completed booking with moderation state |
| `Conversation` | Customer/provider conversation and optional booking context |
| `Message` | Text/image message and read receipt |
| `Favorite` | Unique customer/provider save |
| `Notification` | In-app notification plus delivery timestamps |
| `Subscription` | Provider Pro plan projection and provider IDs |
| `Payment` | Payment attempt/status and idempotency key |
| `VerificationRequest` | Provider evidence and admin decision |
| `Report` | Customer/admin safety and abuse report |
| `AdminAction` | Append-only administrative audit record |
| `Session` | Hashed opaque authentication session |
| `PasswordResetToken` | Hashed, expiring, single-use reset token |
| `RateLimitBucket` | Shared PostgreSQL rate-limit counters |
| `PaymentWebhookEvent` | Signed provider event idempotency/replay ledger |
| `AnalyticsEvent` | Aggregate product events |
| `PushSubscription` | Browser Web Push endpoint and keys |

## Roles and status values

- Users: `CUSTOMER`, `PROVIDER`, `ADMIN`
- Bookings: `PENDING`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `COMPLETED`
- Reviews: `PENDING`, `PUBLISHED`, `REJECTED`
- Subscriptions: `INCOMPLETE`, `TRIALING`, `ACTIVE`, `PAST_DUE`, `CANCELED`, `EXPIRED`
- Payments: `PENDING`, `SUCCEEDED`, `FAILED`, `REFUNDED`
- Verification: `PENDING`, `APPROVED`, `REJECTED`
- Reports: `OPEN`, `REVIEWING`, `RESOLVED`, `DISMISSED`

## Integrity rules

1. A booking stores a server-calculated `price`, `platformFee`, `total`, and `endsAt` snapshot. Client totals are never trusted.
2. Booking creation runs in a serializable transaction and rechecks service state, provider availability, local-time windows, and overlaps.
3. PostgreSQL `btree_gist` exclusion constraint prevents overlapping `PENDING`/`CONFIRMED` bookings for one provider even if two requests race.
4. `Review.bookingId` is unique and review creation requires a `COMPLETED` booking owned by the customer.
5. `Favorite(userId, providerId)` is unique.
6. `Conversation.key` is unique; booking conversations use `booking:{bookingId}`.
7. `Payment.idempotencyKey` and `Payment.providerPaymentId` are unique.
8. Verification documents and private files are never public by path alone; the file route checks ownership/role.
9. Admin role changes, verification decisions, review moderation, and other privileged mutations write `AdminAction` audit records in the same transaction.
10. Search text uses PostgreSQL trigram indexes; provider/category/price/availability filters and pagination execute on the server.

## Time and money

- Timestamps are PostgreSQL `timestamptz` values stored in UTC.
- Tunisia display and recurring availability use `Africa/Tunis`.
- Money is stored as fixed-precision PostgreSQL `Decimal(10,3)` and displayed as TND.
- Platform fee is configuration-driven through `PLATFORM_FEE_PERCENT`.

## Migration commands

```bash
# Generate a client after schema changes
npm run db:generate

# Apply committed migrations in production/CI
npm run db:migrate:deploy

# Create a development migration after changing schema.prisma
npm run db:migrate
```

The migration enables `btree_gist` and `pg_trgm`. The managed PostgreSQL role used for migrations must be allowed to create these extensions, or a DBA can install them once before deployment.
