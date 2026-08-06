# API Reference

Base URL: `http://localhost:4000/api`. All endpoints except `/auth/login` and
`GET /health` (unversioned, `http://localhost:4000/health`) require:

```
Authorization: Bearer <jwt>
```

Errors are JSON: `{ "error": "message" }`, with the status code indicating
the failure (`401` unauthenticated, `403` wrong role, `404` not found,
`409` invalid state transition or unique-key conflict, `400` validation).

## Auth

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | any authenticated user | current user profile |

## Properties

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/properties` | any | List/search/filter. Query: `search`, `city`, `state`, `neighborhood`, `vacancy`, `propertyType`, `owner`, `minHealth`, `maxHealth`. Includes each property's latest `healthScore`. |
| GET | `/properties/:id` | any | Single property record |
| POST | `/properties` | Administrator | Create a property |
| PUT | `/properties/:id` | Administrator | Update a property |
| DELETE | `/properties/:id` | Administrator | Soft-delete (sets `active: false`) |

## Audits

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/audits/properties/:propertyId/run` | Admin / PM / Marketing / Leasing | Runs a full audit for one property; returns `{ auditRunId, findingsCount, failedCount, actionsCreated, actionsAutoResolved, healthScore }` |
| POST | `/audits/run-portfolio` | Administrator | Runs an audit across every active property; returns `{ total, succeeded, failed }` |
| GET | `/audits/properties/:propertyId/runs` | any | Audit history for a property, with rule results |
| GET | `/audits/runs/:id` | any | A single audit run in full |

## Actions (Recommendations)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/actions` | any | Search/filter. Query: `status`, `priority`, `category`, `assignedTo`, `propertyId`, `search`. Sorted by severity (Critical → Low), then newest first. |
| GET | `/actions/:id` | any | Full action detail: property, rule, assignee, comments, history |
| POST | `/actions/:id/status` | any | `{ status: "OPEN"\|"NEEDS_REVIEW"\|"CLOSED", note? }`. `409` if the transition isn't valid from the current status. |
| POST | `/actions/:id/assign` | any | `{ assignedToId: string \| null }` |
| POST | `/actions/:id/comments` | any | `{ body: string }` |

Valid status transitions: `OPEN ⇄ NEEDS_REVIEW`, either → `CLOSED`, and
`CLOSED → OPEN` (manual reopen). See `docs/ARCHITECTURE.md` for how this
differs from the audit engine's *automatic* reopen/auto-close behavior.

## Dashboards

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/dashboards/executive` | any | Portfolio health, action counts, top/worst properties, most common issues, category/priority breakdowns, average resolution time, health trend |
| GET | `/dashboards/properties/:propertyId` | any | Health score + history, current issues, all recommendations, Google visibility, listing sites, reviews, audit runs, action timeline |

## Reports

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/reports/open-actions` | any | `?format=csv\|excel`. All non-closed actions. |
| GET | `/reports/closed-actions` | any | `?format=csv\|excel`. All closed actions. |
| GET | `/reports/audit-history` | any | CSV. `?propertyId=` to scope to one property. |
| GET | `/reports/property/:propertyId` | any | CSV of that property's actions |
| GET | `/reports/executive-summary.pdf` | any | PDF portfolio summary |
| GET | `/reports/executive-summary.json` | any | Same data as the executive dashboard, as JSON |
| GET | `/reports/marketing` | any | CSV. Marketing Report (PRD §16): per-property Marketing health score + open Marketing-category issues |
| GET | `/reports/visibility` | any | CSV. Visibility Report: per-property Visibility health score + open Visibility-category issues |
| GET | `/reports/leasing` | any | CSV. Leasing Report: per-property Leasing health score + open Leasing-category issues |

## Admin — Rules

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/admin/rules` | any | List the rule catalog and each rule's current config |
| PATCH | `/admin/rules/:id` | Administrator | `{ enabled?, weight?, priority? }` |

## Admin — Users

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/admin/users` | Administrator | List all users |
| POST | `/admin/users` | Administrator | `{ name, email, password, role }` |
| PATCH | `/admin/users/:id` | Administrator | `{ name?, role?, active? }` |

## Users (assignment lookup)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/users` | any | Lightweight `{ id, name, role }` list of active users, for action-assignment dropdowns. Distinct from `/admin/users`, which exposes email/creation-date and is restricted to Administrators for account management. |

## Notifications

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/notifications` | any | Notifications addressed to the current user or their role |
| POST | `/notifications/:id/read` | any | Mark a notification read |

The audit pipeline automatically notifies the `PROPERTY_MANAGER` role
whenever a **CRITICAL**-priority action is created or reopened
(`notifyRoleOnCriticalAction` in `recommendationEngine.ts`) — this is the
"send notifications" automation from PRD §17.
