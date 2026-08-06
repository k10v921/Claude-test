# Architecture

PVIP is a two-tier application: a stateless REST API (`server/`) backed by a
relational database, and a React single-page app (`web/`) that consumes it.
It implements the pipeline from the PRD (§19) end to end:

```
Data Source Adapters (Google, AppFolio, Listing Sites)
        │
        ▼
Audit Engine  ──────────────► Listing snapshots persisted per property
        │
        ▼
Rule Engine  (pure functions, one RuleResult per finding)
        │
        ▼
Recommendation Engine  (dedups into Actions, auto-resolves, auto-reopens)
        │
        ▼
Action Workflow Engine  (Open → Needs Review → Closed, with full history)
        │
        ▼
Health Score Calculator  (weighted category rollup, snapshotted over time)
        │
        ├──► Dashboard Engine (executive + per-property aggregation)
        └──► Reporting Engine (CSV / Excel / PDF exports)
```

## Server module map

All server code lives under `server/src/modules/<domain>/`, one folder per
system module from the PRD (§7):

| PRD Module | Code |
|---|---|
| Property Repository | `modules/properties/` |
| Audit Engine | `modules/audit/auditEngine.ts` |
| Rule Engine | `modules/rules/definitions.ts`, `ruleService.ts` |
| Recommendation Engine | `modules/recommendations/recommendationEngine.ts` |
| Action Workflow Engine | `modules/actions/actionWorkflowService.ts` |
| Dashboard Engine | `modules/dashboards/dashboardService.ts` |
| Reporting Engine | `modules/reports/reportingService.ts` |
| Administration | `modules/rules/ruleRoutes.ts`, `modules/users/userRoutes.ts` |
| Property Health | `modules/health/healthService.ts` |
| Notifications | `modules/notifications/notificationService.ts` |

`src/integrations/` holds the external data-source adapters, `src/middleware/`
holds auth and error handling, and `src/app.ts` wires every module's router
onto the Express app.

## Rule Engine

A rule (`src/modules/rules/types.ts`) is a pure function:

```ts
evaluate(input: { property, listings }) => RuleFinding[]
```

Each `RuleFinding` carries a `discriminator` — empty for a property-wide
rule (e.g. `GOOGLE_VISIBILITY`), or a listing source (e.g. `ZILLOW`) for
rules evaluated per-channel (e.g. `MISSING_PHOTOS`). Rules are pure and
unit-tested in isolation (`server/tests/unit/rules.test.ts`) with no
database or network dependency — the Audit Engine is the only caller that
persists their output as `RuleResult` rows.

The built-in catalog (`src/modules/rules/definitions.ts`) covers every
example in PRD §7.C: missing photos, missing CTA, no floor plan, poor
title, low Google visibility, phone mismatch, duplicate listing, low
review count — plus a leasing-readiness rule (missing contact info) so the
Leasing health category has real signal. Rules are data-driven: each has an
`id`, `category`, `priority`, and `weight`, all editable at runtime via the
admin Rules screen (disabling a rule removes it from future audits without
a deploy).

## Audit Engine

`runAuditForProperty(propertyId)`:

1. Creates an `AuditRun` row (status `RUNNING`).
2. Calls every registered `ListingSourceAdapter` in parallel (`Promise.all`,
   with per-adapter try/catch — one failing data source never fails the
   whole audit) and upserts the results into `Listing`.
3. Evaluates every **enabled** rule against the fetched listings, writing
   one `RuleResult` per finding.
4. Hands the run to the Recommendation Engine.
5. Marks the run `COMPLETED` and computes the property's `HealthScoreSnapshot`
   from that specific run's results (not "whatever the latest run happens
   to be" — see the note in `healthService.ts` about why this ordering
   matters).

`runPortfolioAudit()` iterates every active property, isolating failures
per property so one bad property doesn't abort the batch — this is the
mechanism that satisfies "scale to thousands of properties" (§18) without a
single audit's failure taking down the run.

## Recommendation Engine and deduplication

The PRD requires: *"No duplicate Actions may exist for the same (Property
ID + Rule ID + Discriminator)."* This is enforced at the database level —
`Action` has a unique constraint on `(propertyId, ruleId, discriminator)`
(`@@unique(..., name: "dedupKey")` in `prisma/schema.prisma`) — not just in
application logic, so it holds even under concurrent audits.

Given a `RuleResult`:

- **Failing, no existing Action** → create one (`status: OPEN`), history
  event `CREATED`.
- **Failing, existing Action is OPEN/NEEDS_REVIEW** → left untouched; it's
  already being tracked, so nothing is created or duplicated.
- **Failing, existing Action is CLOSED** → reopen the *same row*
  (`reopenCount++`, history event `REOPENED`). The issue recurred; it does
  not get a second identity.
- **Passing, existing Action is not CLOSED** → auto-close it, history event
  `CLOSED` with a note that it was resolved automatically.

This means the full lifecycle of one issue — created, closed, recurred,
closed again — lives on a single `Action` row with a complete
`ActionHistory` trail, matching §12's "never overwrite historical audit
results" alongside §8's no-duplicates rule.

## Action Workflow Engine

Manual transitions (`src/modules/actions/actionWorkflowService.ts`) are
constrained to the PRD's lifecycle (§8): `OPEN ⇄ NEEDS_REVIEW`, either state
→ `CLOSED`, and `CLOSED → OPEN` (a manual reopen, distinct from the
audit-engine's automatic reopen above — both paths increment `reopenCount`
and log to `ActionHistory`). An invalid transition throws
`InvalidTransitionError`, mapped to HTTP 409 by the shared error handler.

## Health Score

`computeHealthScore` (§9) blends five category pass-rates — Visibility 30%,
Marketing 25%, Leasing 20%, Reputation 15%, Compliance 10% — weighted by
each rule's configured `weight` within its category, from a specific audit
run's results. A category with no evaluated rules defaults to 100 (neutral)
rather than 0, so disabling every rule in a category doesn't tank the
score. Every computation is persisted as a `HealthScoreSnapshot`, which is
what powers the health trend charts and never gets overwritten — it's an
append-only time series.

## Dashboard & Reporting Engines

`dashboardService.ts` aggregates directly from the repository layer:
portfolio health (mean of latest snapshots), action counts by status/
priority/category, top and worst five properties by health, most common
open issues, average resolution time (`closedAt - createdAt` across closed
actions), and a day-bucketed health trend. The property dashboard composes
health history, current issues, Google visibility, listing sites, reviews,
recommendations, audit runs, and the action timeline in one call, matching
§11 exactly.

`reportingService.ts` exports CSV (via `json2csv`), a genuine Excel file
(hand-written SpreadsheetML XML — no extra dependency required to produce a
native `.xls` Excel can open), and PDF (via `pdfkit`) for the report types
in §16, including the category-scoped Marketing/Visibility/Leasing reports
(`getCategoryReport`) — one row per property with its current score in that
category and every open issue flagged against it.

## Notification engine

`notificationService.ts` is an in-app notification log (`Notification`
table), addressable to a specific user or broadcast to a role. It's wired
into the pipeline at exactly one point today: `recommendationEngine.ts`
calls `notifyRoleOnCriticalAction` whenever it creates or reopens a
CRITICAL-priority Action, broadcasting to every `PROPERTY_MANAGER` — the
"send notifications" automation from PRD §17. This is the extension point
for outbound channels: hook an email/SMS/Slack delivery worker onto
`notify()` in production without touching the recommendation engine.

## Integration adapters

`src/integrations/types.ts` defines two narrow interfaces:

```ts
interface ListingSourceAdapter {
  readonly source: string;
  fetchListing(property: PropertyIdentity): Promise<ListingSnapshot | null>;
}
interface PropertyManagementAdapter {
  fetchProperties(): Promise<PropertyIdentity[]>;
}
```

The Audit Engine depends only on these interfaces — never on a vendor SDK —
so a real integration is a drop-in replacement with zero changes to rules,
engines, or routes. Today, `src/integrations/registry.ts` wires up:

- `integrations/google/googleAdapters.ts` — Search, Business Profile, Maps,
  Reviews. Real versions would call Google's Custom Search JSON API,
  Business Profile API, and Places API.
- `integrations/listingSites/listingSiteAdapter.ts` — a factory used for
  Zillow, Apartments.com, Rent.com, ApartmentFinder, HotPads, Realtor.com,
  Homes.com, Facebook Marketplace, and Craigslist. Real versions would call
  each partner's syndication feed or API.
- `integrations/appfolio/appfolioAdapter.ts` — the AppFolio property sync
  surface (`PropertyManagementAdapter`). A real version calls AppFolio's
  Reports/Data API.

No credentials for any of these third-party services exist in this
environment, so each currently returns **deterministic mock data**, seeded
per-property (`integrations/mockUtils.ts`) so results are stable across
repeated audits rather than random noise — this is what lets the
recommendation engine's dedup/auto-resolve/auto-reopen logic be
demonstrated and tested meaningfully with `npm run seed`.

**To go live**: implement the interface against the real API/SDK, register
it in `registry.ts` in place of the mock, and set the relevant credentials
in `.env`. Nothing downstream changes.

## Auth & RBAC

JWT-based (`jsonwebtoken`), roles per §13:
`ADMINISTRATOR | EXECUTIVE | PROPERTY_MANAGER | MARKETING | LEASING | READ_ONLY`.
`requireAuth` validates the bearer token; `requireRole(...)` gates specific
routes (e.g. only Administrators manage rules, users, and property records).
Passwords are hashed with bcrypt; nothing sensitive is ever returned from
the API (`passwordHash` is excluded from every user-facing select).

## Database: Postgres, and why "enum-like" columns are plain strings

The Prisma schema (`server/prisma/schema.prisma`) targets Postgres —
`DATABASE_URL` can point at a local instance for development or a free
hosted database (Neon, Supabase, ...) for a zero-cost deployment; see
`docs/DEPLOYMENT.md`. Every hot path already queries through indexed
foreign keys (`propertyId`, `status`, `priority`, `auditRunId`, etc. are
all indexed in the schema), which is what the "10,000+ properties" target
in §18 leans on.

"Enum-like" columns (roles, statuses, priorities, listing sources) are
plain `String` rather than native Prisma `enum`s, with the allowed values
documented in a schema comment and enforced by `zod` validation at the API
boundary. This is a holdover from the project's original SQLite target
(SQLite has no native enum type) that was kept even after moving to
Postgres, since it means the exact same schema/migrations/app code work
against either provider unchanged — promote a column to a real `enum`
block if you want the database itself to reject invalid values.

One correctness note worth calling out: because `priority` is a string, not
a native enum, `ORDER BY priority DESC` at the database layer sorts
*alphabetically* ("MEDIUM" > "LOW" > "HIGH" > "CRITICAL"), not by severity.
The API therefore never asks the database to order by priority — see
`src/modules/actions/priority.ts` for the explicit severity-rank comparator
used everywhere actions need to be priority-sorted (action listing, the
open-actions report, and the executive dashboard's priority breakdown).
