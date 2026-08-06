# Database

Schema source of truth: `server/prisma/schema.prisma`. Default provider is
SQLite (zero-config local/dev); see [Switching to Postgres](#switching-to-postgres)
to run this at production scale.

## Entity relationship overview

```
User ──< Action (assignedTo)             User ──< ActionHistory (actedBy)
                                          User ──< ActionComment (author)

Property ──< Listing
Property ──< AuditRun ──< RuleResult >── Rule
Property ──< Action >── Rule
Property ──< HealthScoreSnapshot

Action ──< ActionHistory
Action ──< ActionComment
```

## Tables

### User
Roles (`role`): `ADMINISTRATOR | EXECUTIVE | PROPERTY_MANAGER | MARKETING | LEASING | READ_ONLY`.
`passwordHash` is bcrypt; never exposed via the API.

### Property
The Property Repository (§7.A). `externalId` holds the AppFolio property ID
once synced (unique, nullable — properties can exist before an AppFolio
sync). `vacancyStatus`: `OCCUPIED | VACANT | PARTIALLY_VACANT | UNKNOWN`.
Soft-deleted via `active: false` rather than row deletion, so historical
audits/actions referencing a retired property remain intact.

### Listing
One row per (property, external source) — the property's presence on a
given channel: Google Search/Business Profile/Maps/Reviews, or a
syndication site (Zillow, Apartments.com, etc.; `source: "OTHER"` covers any
future partner without a migration). Refreshed on every audit run via
upsert (latest row per `(propertyId, source)` is found and updated, since
SQLite can't express that as a native composite unique key alongside the
adapter's create-or-update flow — see `auditEngine.ts`).

### AuditRun / RuleResult
`AuditRun` is one audit execution for one property (`status`: `RUNNING |
COMPLETED | FAILED`); rows are **never deleted or overwritten** — this is
what satisfies §12's "never overwrite historical audit results." Each
`RuleResult` is one finding from one rule during that run (`discriminator`
distinguishes multiple findings from the same rule, e.g. one per listing
source).

### Rule
The Rule Engine's catalog, seeded from `src/modules/rules/definitions.ts` on
boot (`syncRuleCatalog`). `category` ∈ `Visibility | Marketing | Leasing |
Reputation | Compliance` (matches the health-score weighting in §9).
`enabled`, `weight`, and `priority` are editable at runtime via the admin
Rules screen without a code change.

### Action
The Recommendation / Action Workflow Engine (§7.D–E). This is the table
with the PRD's core invariant:

```prisma
@@unique([propertyId, ruleId, discriminator], name: "dedupKey")
```

enforced at the database level, not just in application code — see
`docs/ARCHITECTURE.md#recommendation-engine-and-deduplication` for exactly
how create / reopen / auto-close map onto this single row per issue.
`status` ∈ `OPEN | NEEDS_REVIEW | CLOSED`; `priority` ∈ `LOW | MEDIUM | HIGH
| CRITICAL`.

### ActionHistory
Append-only audit trail per action: `CREATED | UPDATED | STATUS_CHANGED |
ASSIGNED | REOPENED | CLOSED | COMMENTED`, with `fromValue`/`toValue` and an
optional `note`. This is what §12 ("Track: Created, Updated, Closed,
Reopened, Assignments, Comments") maps onto directly.

### ActionComment
Free-text comments on an action, each also mirrored into `ActionHistory` as
a `COMMENTED` event so the timeline is complete from one query.

### HealthScoreSnapshot
Append-only time series — one row per property per audit run — of the five
category scores plus the overall blended score (§9). Never updated in
place; this is what powers health trend charts and "measure improvements"
(§5) without any risk of losing history.

### Notification
In-app notification log, addressable to a specific `userId` or broadcast to
a `role`. The extension point for outbound channels (email/SMS/Slack) — see
`src/modules/notifications/notificationService.ts`.

## Why enum-like columns are plain strings

SQLite has no native enum type. Columns that are conceptually enums (
`User.role`, `Property.vacancyStatus`, `Listing.source`, `Action.status`,
`Action.priority`, `ActionHistory.eventType`) are `String` in the schema,
with the allowed values documented in a comment directly above each model
and enforced by `zod` schemas at the API boundary (see any `routes.ts`).
Switching `datasource.provider` to `postgresql` or `mysql` lets you promote
these back to real Prisma `enum` blocks with no application code changes —
Prisma's schema is written to make that a mechanical follow-up, not a
rewrite.

One consequence to know about: `ORDER BY` on these string columns is
**alphabetical**, not semantic. The application never asks the database to
sort by `priority`; see `server/src/modules/actions/priority.ts` for the
severity-rank comparator used instead everywhere actions must be
priority-ordered.

## Switching to Postgres

1. In `server/prisma/schema.prisma`, set `datasource.provider = "postgresql"`.
2. Point `DATABASE_URL` at your Postgres instance (`server/.env`).
3. Optionally promote the string "enum-like" columns listed above back to
   real `enum` blocks — recommended at scale for storage/index efficiency
   and DB-level integrity, not required for correctness (the app already
   validates values at the API boundary).
4. Run `npx prisma migrate dev` to generate and apply a fresh migration
   against Postgres, then `npm run seed` if you want the demo portfolio.

No application code changes are required beyond step 3.
