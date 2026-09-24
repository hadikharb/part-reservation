# Taski API reference

All JSON endpoints return an error shape of:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the submitted information.",
    "fields": {}
  }
}
```

Authenticated endpoints use the `taski_session` HTTP-only cookie. Mutating browser actions use same-origin checks. Do not expose session cookies or provider secrets to client JavaScript.

## Public/search

### `GET /api/search`

Server-side provider discovery.

Query parameters:

- `q` — service/provider text
- `category` — category slug
- `city` — city name
- `minRating`, `maxPrice`, `minPrice`
- `verified=true|false`
- `available=true|false`
- `latitude`, `longitude`, `distance` — radius search in kilometres
- `sort=recommended|rating|price|distance`
- `page`, `limit` — bounded pagination

Returns `{ results, total, page, pageCount }`.

### `GET /api/bookings/slots?serviceId={id}&date=YYYY-MM-DD`

Returns `{ slots: string[] }` for the service/provider’s local recurring availability, excluding conflicts. The date is interpreted in the provider timezone.

### `GET /api/health`

Returns `{ status, service, timestamp }` with `503` when PostgreSQL is unavailable.

## Account and mutations

The primary business mutations are typed Next.js server actions under `src/modules/*/actions.ts`. They are intentionally not exposed as an unvalidated public JSON API. The action names include:

- `registerAction`, `loginAction`, `logoutAction`
- `forgotPasswordAction`, `resetPasswordAction`
- `createBookingAction`, `transitionBookingAction`
- `sendMessageAction`, `startConversationAction`
- `createReviewAction`
- `createServiceAction`, `updateProviderProfileAction`, `addAvailabilityAction`
- `startSubscriptionAction`, `activateMockPaymentAction`, `cancelSubscriptionAction`
- admin role/category/verification/report/review actions

Every action validates input with Zod, checks role/ownership, rate-limits sensitive operations, and uses a server-side transaction where state changes must be atomic.

## Messages

### `GET /api/messages?conversationId={id}&since={ISO}`

Requires a conversation participant. Returns new messages and marks messages from other participants as read. Polling every four seconds provides the development real-time transport; a production realtime provider can replace this adapter without changing the domain service.

## Uploads

### `POST /api/uploads`

Requires an authenticated user and same-origin request. Accepts `multipart/form-data`:

- `file`: JPEG, PNG, or WebP, maximum 5 MB
- `scope`: `avatars`, `providers`, `services`, `bookings`, `reviews`, `messages`, or `verifications`
- `resourceId`: required for messages/reviews/services as appropriate

The server verifies MIME signature bytes, generates the storage key, and returns `{ key, url, size, contentType }`. Local development stores bytes under `.data/uploads`; production should use the Supabase adapter.

### `GET /api/files/{key}`

Serves a file only after a database ownership/publication check. Verification, booking, and message files are private; published service/review/portfolio images are cacheable.

## Maps

### `POST /api/maps/geocode`

Authenticated body: `{ "address": "..." }`. Uses the configured map adapter. The booking action also geocodes addresses server-side when coordinates are absent.

## Payments and webhooks

### `POST /api/webhooks/{provider}`

Configured payment providers post a signed event to this route. The raw body is verified before parsing. Supported event types in the provider contract are:

- `payment.succeeded`
- `payment.failed`
- `refund.succeeded`

The event must reference an existing `Payment` and match its provider payment ID. Provider event IDs are recorded in `PaymentWebhookEvent`, so duplicate deliveries are acknowledged without applying the state change twice. A successful subscription event activates the subscription and updates provider search priority.

## Notifications

### `POST /api/push/subscribe`

Authenticated body is a browser PushSubscription JSON object. It upserts the endpoint for the current user.

### `GET|POST /api/cron/notifications`

Requires `Authorization: Bearer $CRON_SECRET`. Sends pending notification emails, records delivery timestamps, and removes expired rate-limit buckets. `vercel.json` schedules this endpoint every five minutes.

## Status codes

- `200` successful read/update
- `201` created resource
- `401` unauthenticated
- `403` authenticated but not authorized
- `404` resource not found or intentionally concealed
- `409` uniqueness/conflict
- `413` upload too large
- `415` unsupported file
- `422` validation error
- `429` rate limit
- `500` unexpected server error (technical details are logged, not returned)
