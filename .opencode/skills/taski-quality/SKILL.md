---
name: Taski Quality
description: Implement and review changes in Taski, a Tunisia-first local-services marketplace built with Next.js 16, React 19, TypeScript, Prisma, and Tailwind CSS. Use for feature work, bug fixes, refactors, UI work, API or schema changes, security reviews, and release verification.
---

# Taski Quality

Use this skill for every non-trivial Taski change. Preserve the application's architecture and verify behavior instead of only making the requested surface appear to work.

## Product Context

Taski is a two-sided local-services marketplace for customers, providers, and administrators. It supports discovery, booking, messaging, reviews, subscriptions, administration, analytics, and provider integrations.

The product is Tunisia-first and supports English, French, and Tunisian Arabic. Booking money is in TND and business times use the `Africa/Tunis` timezone.

## Read Before Editing

1. Read `package.json`, `README.md`, and the closest existing implementation.
2. For security-sensitive work, read `docs/SECURITY.md`.
3. For deployment or production-provider work, read `docs/DEPLOYMENT.md`.
4. For API work, read `docs/API.md` and the relevant module schema, action, and service.
5. Preserve established naming, imports, component patterns, and domain boundaries.

## Architecture Invariants

- Keep App Router pages and layouts as composition layers.
- Put business invariants and database access in server-side module services.
- Keep server actions thin: validate input, establish session context, authorize, call a service, then shape the result.
- Keep external systems behind the interfaces under payments, storage, maps, notifications, and related module adapters.
- Preserve the domain layout under `src/modules`; do not create parallel structures without a strong reason.
- Import server-only modules only from server contexts.
- Do not edit generated `.next` output, TypeScript build state, or generated Prisma client code by hand.

## Security Requirements

For every protected operation:

1. Validate all external input with the existing Zod conventions.
2. Authenticate on the server.
3. Authorize the specific resource, not only the route or role.
4. Scope database queries to the authorized user or entity.
5. Return safe errors without leaking secrets or private records.

Also verify:

- Session cookies remain HTTP-only and secure in production.
- Passwords and tokens never enter client bundles, logs, URLs, or analytics.
- CSRF, signature verification, replay handling, and rate limits remain intact where already required.
- Upload type, size, storage path, and authorization are validated server-side.
- Webhooks validate origin-specific signatures before parsing trusted state.
- Production adapters reject unsafe mock behavior.

Never weaken authentication, authorization, validation, rate limiting, CSRF, CSP, or webhook checks to make a feature pass.

## Data and Prisma

- Use parameterized Prisma queries; never concatenate untrusted input into SQL.
- Use transactions for multi-write invariants such as booking creation, overlap protection, and subscription changes.
- Preserve uniqueness and foreign-key constraints.
- Add indexes for new query and sorting paths.
- Make migrations reversible where practical and avoid destructive production changes without explicit approval.
- Never run the destructive seed against production-like data.
- Check pagination and unbounded query behavior.

## Internationalization and RTL

- Do not introduce hard-coded user-facing English strings when the surrounding flow is localized.
- Update all three locale dictionaries when adding shared product copy.
- Keep translation keys consistent and preserve fallback behavior.
- Verify layout and interaction direction in Arabic RTL as well as English and French LTR.
- Use locale- and timezone-safe date, number, and currency formatting.
- Do not perform time or price calculations in the browser when the server is authoritative.

## Frontend and Accessibility

- Preserve the established mobile-first marketplace visual language and component primitives.
- Provide explicit loading, empty, error, success, and disabled states.
- Use semantic HTML and maintain a logical heading structure.
- All interactive controls must be keyboard reachable with visible focus.
- Labels, errors, dialogs, menus, and status changes must be accessible to assistive technology.
- Meet WCAG 2.2 AA contrast targets and respect reduced-motion preferences.
- Verify narrow mobile, tablet, and desktop layouts without horizontal overflow.
- Keep touch targets usable and do not hide essential information behind hover.
- For substantial visual work, also load the `frontend-design` skill.
- For browser interaction and regression testing, also load the `webapp-testing` skill.

## Performance

- Avoid unintended client boundaries; keep server-only logic on the server.
- Use async server components where interaction does not require the client.
- Avoid waterfalls in data fetching and parallelize independent work.
- Use pagination for unbounded collections.
- Optimize images with Next.js image primitives and stable dimensions.
- Load expensive client features only when they provide value on that surface.
- Treat bundle and Lighthouse regressions as defects, not expected cleanup.

## Validation Workflow

Choose the smallest relevant validation first, then broaden before completion.

1. Run the nearest existing targeted test or static validation.
2. Run `npm run check` for lint and TypeScript validation.
3. Run `npm run build` for App Router, server/client boundary, and production-build validation.
4. For UI changes, exercise the affected route in a browser and inspect console and network errors.
5. For booking, auth, messaging, admin, payment, upload, or notification flows, verify both success and failure paths.
6. For schema changes, validate Prisma generation and the migration path without applying destructive data operations.

If the repository lacks a needed test harness, state that clearly. Add focused tests when the change introduces meaningful logic or when test infrastructure already exists for the module.

Never claim a command passed unless it was actually run in this workspace. Report commands that could not be run and why.

## Review Mode

When reviewing rather than implementing, prioritize concrete findings:

1. Security and authorization
2. Data integrity and concurrency
3. Accessibility and localization
4. Correct state and error handling
5. Performance and maintainability
6. Missing tests

For each finding, include the file and line, the failure scenario, and the smallest credible correction. Avoid style-only comments unless they directly affect maintenance or correctness.

## Definition of Done

A Taski change is complete when:

- The requested behavior works in all affected roles and locales.
- Authorization and validation are enforced server-side.
- Loading, empty, error, and success states are intentional.
- Mobile, keyboard, and RTL behavior have been considered.
- Relevant checks pass and remaining risks are stated plainly.
- Unrelated files and user work remain untouched.
