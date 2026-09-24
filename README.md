# Taski

**Find someone. Get it done.**

Taski is a Tunisia-first, two-sided local-services marketplace for customers and service providers. It includes customer discovery and booking, provider operations, secure messaging, reviews, subscriptions, administration, analytics, localization, and provider adapters for external services.

> The Figma file/export was not included with the brief. The UI is a polished mobile-first implementation of the supplied product direction. Share the Figma URL or exported assets for pixel-level refinement.

## Included

- Public home, category, search, and SEO-friendly provider pages
- Server-side provider search with city, category, rating, price, verification, availability, distance, sorting, and pagination
- Server-authoritative booking pricing, availability validation, overlap protection, attachments, and confirmation
- Database-backed authentication with HTTP-only sessions, password hashing, reset links, RBAC, and protected routes
- Customer booking management, cancellation, reviews, and optional review photos
- Provider profile, services, prices, availability, portfolio, booking requests, analytics, and Taski Pro
- Conversation authorization, text/image messages, read status, booking context, and four-second live polling
- Admin overview, users, providers, bookings, categories, reviews, verifications, reports, subscriptions, and analytics
- English, French, and Tunisian Arabic dictionaries with RTL layout support
- TND formatting and `Africa/Tunis` timezone-aware booking logic
- Email, web push, map, storage, and payment provider interfaces with development adapters
- Seed data: 20 providers, 10 categories, 40 services, 50 customers, 120 bookings, and 100 reviews

## Stack

- Next.js 16 App Router + React 19 + TypeScript
- Tailwind CSS 4
- PostgreSQL + Prisma 6
- Vercel-compatible deployment
- Optional Supabase Storage, Resend, Web Push, Nominatim, and a hosted Tunisian payment gateway adapter

## Quick start

### 1. Requirements

- Node.js 20.9+ (Node 22 recommended)
- A PostgreSQL database (local installation, Supabase, Neon, Railway, Render, or another managed provider)
- npm

If Docker is available, start the included local database:

```bash
docker compose up -d postgres
```

### 2. Install and configure

```bash
npm install
cp .env.example .env
```

Set at minimum:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?schema=public"
DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/DB?schema=public"
APP_URL="http://localhost:3000"
TASKI_SECRET="a-random-secret-at-least-32-characters-long"
```

The development defaults use local storage, console email/push, mock maps, and a mock payment adapter. Mock payment activation is disabled when `NODE_ENV=production`.

### 3. Create the schema and seed data

```bash
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
```

For local schema iteration instead of deployment migration:

```bash
npm run db:migrate
```

The seed is intentionally destructive for development databases: it clears Taski tables before inserting fictional data. Never run it against production.

### 4. Run the app

```bash
npm run dev
```

Open `http://localhost:3000`. The root route redirects to `/en`, `/fr`, or `/ar` based on the request/default locale.

### Demo accounts

All seeded accounts use the password `TaskiDemo123!`:

- Customer: `customer1@taski.test`
- Provider: `provider1@taski.test`
- Admin: `admin@taski.test`

## Useful commands

```bash
npm run dev                 # local development
npm run build               # production build
npm run start               # serve the production build
npm run lint                # ESLint
npm run typecheck           # TypeScript without emitting
npm run check               # lint + typecheck
npm run db:generate         # regenerate Prisma client
npm run db:migrate          # create/apply a local migration
npm run db:migrate:deploy   # apply committed migrations
npm run db:seed             # reset and seed development data
npm run db:studio           # open Prisma Studio
```

## Routes

### Public

- `/en`, `/fr`, `/ar` — localized home
- `/{locale}/search` — indexed provider discovery
- `/{locale}/categories/{slug}` — category landing page
- `/{locale}/providers/{slug}` — public provider profile and booking entry point
- `/{locale}/book/{serviceId}` — booking flow

### Account

- `/{locale}/login`, `/register`, `/forgot-password`, `/reset-password`
- `/{locale}/bookings`, `/bookings/{id}`
- `/{locale}/messages`, `/messages/{id}`
- `/{locale}/profile`, `/notifications`

### Provider

- `/{locale}/provider` — dashboard
- `/{locale}/provider/bookings`
- `/{locale}/provider/profile`
- `/{locale}/provider/services`
- `/{locale}/provider/availability`
- `/{locale}/provider/analytics`
- `/{locale}/provider/subscription`

### Admin

- `/{locale}/admin`
- `/{locale}/admin/{users|providers|bookings|categories|reviews|verifications|reports|subscriptions|analytics}`

### API and operations

See [`docs/API.md`](docs/API.md). The health endpoint is `/api/health`.

## Architecture

The code is organized by domain under `src/modules`:

```text
src/
├── app/                    # App Router pages, layouts, API routes
├── components/             # reusable UI, layout, marketplace, forms
├── config/                 # platform and locale configuration
├── i18n/                   # en/fr/ar dictionaries
├── lib/                    # database, env, security, validation, utilities
├── modules/
│   ├── admin/
│   ├── analytics/
│   ├── auth/
│   ├── bookings/
│   ├── categories/
│   ├── maps/
│   ├── messages/
│   ├── notifications/
│   ├── payments/
│   ├── providers/
│   ├── reports/
│   ├── reviews/
│   ├── search/
│   ├── services/
│   ├── storage/
│   ├── subscriptions/
│   └── users/
└── proxy.ts                # locale redirect + coarse protected-route gate
```

Pages are thin composition layers. Business invariants live in server-side module services and actions. External systems sit behind interfaces in `payments`, `storage`, `maps`, and `notifications`.

## Environment and integrations

Copy [`.env.example`](.env.example) and set the provider values for the deployment target. Development adapters are deliberately explicit and are rejected for payment/email/push in production when they would be unsafe.

Production providers still requiring account credentials/approval are listed in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#external-credentials-checklist). The business layer does not need to change when a Tunisian payment gateway is selected; implement the `PaymentProvider` interface and set the provider factory to that adapter.

## Publish to Vercel

1. Push this directory to a Git provider.
2. Import the repository into Vercel.
3. Add every production environment variable from `.env.example` in Project Settings → Environment Variables. Set `APP_URL` to the final HTTPS origin.
4. Use a managed PostgreSQL database and set `DATABASE_URL` (and `DIRECT_URL` if your provider uses a pooled URL).
5. In a release/CI step run:

   ```bash
   npm run db:generate
   npm run db:migrate:deploy
   npm run build
   ```

6. Deploy. Configure the payment webhook as `https://YOUR_DOMAIN/api/webhooks/payments` and the notification cron as configured in `vercel.json`.
7. Configure a custom domain and verify `/api/health`.

Detailed deployment, storage, webhook, and rollback guidance is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Security and operations

Read [`docs/SECURITY.md`](docs/SECURITY.md) before production launch. It includes the authentication model, authorization matrix, upload controls, rate limits, CSP, webhook verification, database constraints, audit logging, and a release checklist.

## Data and privacy

The seed contains fictional names, businesses, and data. Analytics events intentionally store aggregate interaction properties rather than message contents, addresses, or unnecessary personal information. Review retention, consent, provider terms, and Tunisia-specific legal requirements with counsel before launch.
