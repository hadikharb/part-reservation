# Taski deployment guide

## Recommended production topology

- **Web:** Vercel (Next.js App Router)
- **Database:** managed PostgreSQL 15+ with connection pooling (Neon, Supabase, RDS, or equivalent)
- **Files:** private Supabase Storage bucket or an equivalent S3-compatible provider
- **Email:** Resend or the selected transactional email provider
- **Payments:** a hosted Tunisian payment gateway implementing the Taski `PaymentProvider` contract
- **Maps:** Nominatim for a low-cost initial deployment or a commercial geocoder
- **Push:** Web Push with VAPID keys
- **Monitoring:** provider health checks plus centralized logs/errors

## 1. Provision PostgreSQL

Create a database and a migration role. Enable the extensions required by the committed migration:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

Set `DATABASE_URL` to the runtime connection string. If the provider separates pooled runtime and direct migration URLs, set `DIRECT_URL` as well.

## 2. Configure Vercel

Import the Git repository. Add environment variables under Project Settings → Environment Variables for **Preview** and **Production**:

```env
APP_URL=https://app.example.tn
DATABASE_URL=...
DIRECT_URL=...
TASKI_SECRET=<random 32+ characters>
SESSION_COOKIE_NAME=taski_session
SESSION_TTL_DAYS=30
DEFAULT_LOCALE=en
DEFAULT_TIMEZONE=Africa/Tunis
PLATFORM_FEE_PERCENT=8
CRON_SECRET=<random 24+ characters>
```

Do not set `NODE_ENV` manually; Vercel sets it.

## 3. Configure integrations

### Supabase Storage

1. Create a **private** bucket, for example `taski-private`.
2. Set `STORAGE_PROVIDER=supabase`.
3. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`.
4. Keep the service-role key server-only. The app proxies downloads through its authorization-aware file route.

### Email

Set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, and a verified `EMAIL_FROM`. Test password reset, booking, message, and verification emails in staging.

### Maps

Set `MAP_PROVIDER=nominatim` for OpenStreetMap geocoding or implement another `MapProvider`. Respect provider rate limits and terms. The current adapter sends a descriptive User-Agent.

### Web Push

Generate VAPID keys, set `PUSH_PROVIDER=webpush`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`. Deploy `public/sw.js` and test on a real HTTPS origin.

### Payments

The included `mock` adapter is for local development only. A `generic` adapter is also included as a reference for a hosted gateway that exposes `POST /checkout` and `POST /refunds` plus an HMAC-signed webhook. For a Tunisian provider:

1. Implement `PaymentProvider` in `src/modules/payments` (or add a provider module).
2. Map provider checkout/webhook payloads to the Taski contract.
3. Verify signatures using the raw request body.
4. Set the payment factory to the production adapter and configure its API key/secret.
5. Add provider subscription IDs and reconciliation for missed webhooks.
6. Test success, failure, refund, cancellation, duplicate webhook, and out-of-order webhook events.

Business code uses `Payment` and `Subscription` projections, so it does not contain provider-specific checkout logic.

## 4. Run migrations during release

Use a CI/release command, not a browser request:

```bash
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run build
```

Never use `db:seed` in production.

## 5. Webhooks and cron

Configure the payment provider webhook:

```text
POST https://app.example.tn/api/webhooks/payments
```

The app expects a provider reference/payment ID and a signature in `x-payment-signature` (or adapt the provider adapter to its header). The included Vercel cron calls `/api/cron/notifications` every five minutes and requires `Authorization: Bearer $CRON_SECRET`.

## 6. Custom domain and smoke test

1. Add the domain in Vercel and set `APP_URL` to its canonical HTTPS origin.
2. Verify `/api/health` returns `200`.
3. Register a customer, create a provider, search, select a slot, book, message, complete, and review in staging.
4. Verify a duplicate booking request is rejected.
5. Verify private booking/message/verification files return 404 to another user.
6. Verify an admin action creates an audit record.
7. Verify payment webhook replay and signature failure behavior.
8. Verify backups and rollback before enabling real users.

## External credentials checklist

The application runs with development adapters, but these are required for a real launch:

- [ ] Managed PostgreSQL `DATABASE_URL` and `DIRECT_URL`
- [ ] Strong `TASKI_SECRET` and `CRON_SECRET`
- [ ] Private Supabase/S3 storage URL, bucket, and service credential
- [ ] Transactional email API key and verified sender
- [ ] Map/geocoder production quota/credential if not using Nominatim
- [ ] Web Push VAPID public/private keys
- [ ] Selected Tunisian payment gateway API key, checkout configuration, and webhook secret
- [ ] Custom domain and HTTPS
- [ ] Error monitoring and uptime alerting
- [ ] Backup/restore and incident-response ownership

## Scaling notes

- Search is paginated and indexed; move from the initial raw SQL query to a dedicated search service only when query volume requires it.
- Polling messaging works for the MVP. At higher volume, implement the same message service behind Supabase Realtime, Ably, Pusher, or a WebSocket gateway.
- PostgreSQL rate-limit buckets are shared across instances. For very high volume, replace with Redis/Upstash while retaining the `rateLimit` contract.
- Use a connection pooler for serverless database connections and reserve the direct URL for migrations.
- Keep provider adapters stateless and horizontally scalable.
