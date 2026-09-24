# Taski architecture

## Product boundary

Taski is a Tunisia-first, bilingual/trilingual local-services marketplace. Public discovery is server-rendered and indexable; authenticated workflows are role-scoped. Business rules live in server-side domain services, not pages or components.

## Layers

1. **App Router** — routes, layouts, metadata, server actions, and thin API handlers.
2. **Modules** — `auth`, `users`, `providers`, `services`, `categories`, `search`, `bookings`, `messages`, `reviews`, `payments`, `subscriptions`, `notifications`, `admin`, and `analytics`.
3. **Infrastructure** — Prisma, session auth, rate limiting, storage, maps, email, push, and payment adapters.
4. **UI** — shared accessible primitives plus feature-specific client forms.

Each feature exposes validated service functions and DTOs. UI code does not access Prisma directly where a domain invariant is involved.

## Primary route map

- Public: `/`, `/search`, `/categories/[slug]`, `/providers/[slug]`
- Auth: `/login`, `/register`, `/forgot-password`, `/reset-password`
- Customer: `/book/[serviceId]`, `/bookings`, `/bookings/[id]`, `/messages`, `/messages/[id]`
- Provider: `/provider`, `/provider/profile`, `/provider/services`, `/provider/availability`, `/provider/analytics`, `/provider/subscription`
- Admin: `/admin`, `/admin/users`, `/admin/providers`, `/admin/bookings`, `/admin/categories`, `/admin/reviews`, `/admin/verifications`, `/admin/reports`, `/admin/subscriptions`
- API: `/api/auth/[...nextauth]`, `/api/search`, `/api/bookings`, `/api/messages`, `/api/uploads`, `/api/webhooks/[provider]`, `/api/cron/notifications`

## Authentication and authorization

- Database-backed credentials use a modern password hash and an HTTP-only, secure, same-site session cookie.
- Session lookup is server-only. Middleware provides an early redirect for coarse route protection; every server mutation repeats authorization.
- Roles are `CUSTOMER`, `PROVIDER`, and `ADMIN`. A provider must own the referenced `ProviderProfile`; customers can only access their own bookings/conversations; admins require an active admin role.
- Administrative mutations write an `AdminAction` audit record in the same transaction.
- OAuth/Supabase can be added as an identity provider without changing domain authorization.

## Data integrity and concurrency

- Prices, platform fees, and totals are always read from `Service` and platform configuration on the server.
- Booking creation runs in a serializable transaction. It checks provider availability, conflicts, user roles, and service state, then inserts the booking.
- PostgreSQL constraints enforce one review per booking, one favorite per user/provider, unique conversation membership, and unique successful payment references.
- Time values are stored as UTC `timestamptz`; the IANA zone `Africa/Tunis` controls display and local availability rules.
- Ratings are recalculated transactionally from approved/completed-booking reviews.

## Search

Prisma filters `q`, category, city, price range, verified state, minimum rating, and availability. PostgreSQL trigram/full-text indexes support text lookup; geospatial columns and indexes are ready for bounding-box/radius queries. Results are cursor-paginated and ranked with verified, Pro, rating, and response/quality signals without loading the full marketplace client-side.

## Integrations

- `PaymentProvider`: create checkout/payment intent, retrieve, refund, and verify webhooks; provider event IDs are deduplicated in `PaymentWebhookEvent`. Tunisian providers can implement this contract; business modules only use `Payment` and `Subscription`.
- `SubscriptionProvider`: create/change/cancel recurring plans through the same payment abstraction.
- `StorageProvider`: signed upload/finalize/delete operations with MIME, size, ownership, and path validation.
- `MapProvider`: geocode, reverse-geocode, and static-map URL generation.
- `NotificationProvider`: email and web-push delivery with durable outbox records.
- In-memory/local adapters are development-only; production validation rejects unsafe mock configuration.

## Security controls

Zod validation at every boundary, argument allow-listing for Prisma filters, HTML escaping, secure headers/CSP, CSRF origin checks for mutations, IP/user-keyed rate limits, least-privilege signed upload URLs, private conversation records, webhook signature verification, idempotency keys, generic public errors, and structured server-only logs.

## Critical flows

1. **Discovery:** localized home data → indexed search → provider metadata → service selection.
2. **Booking:** authenticated customer → choose slot → server availability/price quote → transactional booking → notification → confirmation.
3. **Messaging:** participant-only conversation → validated attachment → message → read receipts and optional realtime adapter.
4. **Review:** completed booking ownership → one review → moderation-ready record → rating recomputation.
5. **Pro:** provider selects a plan → provider-specific checkout → verified webhook → subscription projection changes ranking/features.
6. **Verification:** provider evidence → admin review → audit log and provider verification update.

## Deployment

Next.js runs on Vercel. PostgreSQL is managed (Supabase/Neon/RDS), Prisma migrations run in CI, secrets live only in encrypted environment settings, storage uses a private bucket with signed access, and webhooks point to the deployed origin. The app is stateless apart from PostgreSQL/object storage, allowing horizontal scaling. Realtime and push can be introduced behind adapters without coupling domain code to one vendor.
