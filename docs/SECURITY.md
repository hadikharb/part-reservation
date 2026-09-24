# Taski security checklist

## Authentication

- [x] Passwords hashed with bcrypt cost 12 in the application.
- [x] Sessions use 256-bit opaque random tokens; only SHA-256 token hashes are stored.
- [x] Cookies are HTTP-only, SameSite=Lax, secure in production, path-scoped, and expiring.
- [x] Expired sessions are rejected and deleted.
- [x] Password reset tokens are random, hashed, expiring, single-use, and invalidate existing sessions after reset.
- [x] Login/reset endpoints are rate-limited and return generic credential errors.
- [ ] For a high-risk production launch, add email verification, MFA for admins, and an external identity provider/Supabase Auth if required by compliance.

## Authorization

- [x] `CUSTOMER`, `PROVIDER`, and `ADMIN` roles are checked server-side.
- [x] Provider mutations require ownership of `ProviderProfile`.
- [x] Customer booking/review mutations require booking ownership and completion.
- [x] Conversation/message access requires customer/provider participation; admin access is explicit.
- [x] Admin pages and actions require an admin role; protected route gating is repeated in layouts/actions.
- [x] Admin decisions write an `AdminAction` audit record transactionally.

## Input and output

- [x] Zod validation at server-action/API boundaries.
- [x] Prisma argument allow-listing; no user-provided SQL identifiers or raw search fragments.
- [x] Search uses parameterized SQL and indexed filters.
- [x] Text is rendered as React text; no HTML injection surface.
- [x] Same-origin checks protect server mutations; SameSite cookies provide CSRF defense in depth.
- [x] `next.config.ts` sets CSP, HSTS, frame denial, MIME sniffing protection, referrer policy, and permissions policy.
- [ ] Add a nonce-based CSP if the deployment needs to remove `'unsafe-inline'` for scripts.

## Marketplace integrity

- [x] Booking price, fee, total, duration, provider, and service are loaded server-side.
- [x] Booking lead time and maximum advance window enforced.
- [x] Availability is rechecked in a serializable transaction.
- [x] PostgreSQL exclusion constraint blocks overlapping active provider bookings.
- [x] One review per booking, completed-booking ownership, and rating recomputation are enforced.
- [x] Payment idempotency keys and provider IDs are unique.
- [x] Webhook signatures are verified against the raw body before state changes.
- [x] Provider event IDs are stored uniquely so webhook delivery is replay-safe.

## Files and integrations

- [x] Upload size and MIME allow-list enforced.
- [x] JPEG/PNG/WebP magic bytes checked; SVG and arbitrary files rejected.
- [x] Storage keys generated server-side; path traversal blocked.
- [x] Private files require participant/owner/admin authorization.
- [x] Provider secrets are server-only and never prefixed with `NEXT_PUBLIC_` except the intentionally public VAPID key.
- [x] Local mock payment/email/push adapters fail closed in production where appropriate.
- [ ] Configure private Supabase Storage bucket policies and lifecycle rules before production uploads.
- [ ] Configure the selected Tunisian gateway’s signed webhook secret and reconciliation job.

## Abuse and operations

- [x] PostgreSQL-backed rate limiting works across Vercel instances.
- [x] Reports, verification requests, and admin moderation exist.
- [x] Cron secret protects notification processing.
- [x] Health endpoint and structured server logs support monitoring.
- [ ] Add centralized error reporting (Sentry/OTel), audit-log export, abuse alerting, and backup/restore drills.
- [ ] Perform dependency scanning, penetration testing, privacy review, and Tunisia regulatory review before launch.

## Production release gate

Do not launch until all external credentials, database backups, webhook tests, email delivery tests, storage policies, admin MFA, monitoring, and a rollback plan are verified.
