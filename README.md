# PVIP — Property Visibility Intelligence Platform

A web platform for Walls Property Management (WPM) that continuously audits every
managed property's online visibility, marketing quality, leasing readiness, and
digital health — replacing manual spreadsheet audits with an automated workflow
of rules, recommendations, and tracked actions.

Built against `docs/PRD.md`'s requirements: a Property Repository, Audit Engine,
Rule Engine, Recommendation Engine, Action Workflow Engine, Dashboard Engine,
Reporting Engine, and Admin module, with role-based access, deduplicated
recommendations, and full history.

## Get it live for free

**→ [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#free-hosting-render--neon)** — deploy
the whole app (UI + API + database) to a real URL on Render + Neon's free
tiers, no credit card, about 10 minutes.

## Repository layout

```
server/   REST API — Node.js, TypeScript, Express, Prisma, Postgres. Also serves
          the built web app, so the whole platform is one deployable service.
web/      Executive & property dashboards, admin panel — React, Vite, TypeScript
docs/     Architecture, API, database, deployment, and user documentation
render.yaml  One-click free-hosting blueprint (see docs/DEPLOYMENT.md)
```

## Quickstart (local development)

Requires Node.js 20+ and a Postgres database (local install, Docker, or a
free [Neon](https://neon.tech) branch — see `server/.env.example`).

```bash
# 1. API server
cd server
cp .env.example .env   # edit DATABASE_URL if not using the local-Postgres default
npm install
npx prisma migrate dev
npm run seed        # creates demo users + a 12-property sample portfolio, runs initial audits
npm run dev          # http://localhost:4000

# 2. Web app (in a second terminal)
cd web
npm install
npm run dev          # http://localhost:5173 (proxies /api to :4000)
```

Sign in with any seeded demo account — password `password123` for all of them:

| Role | Email |
|---|---|
| Administrator | admin@wallspm.com |
| Executive | executive@wallspm.com |
| Property Manager | pm@wallspm.com |
| Marketing | marketing@wallspm.com |
| Leasing | leasing@wallspm.com |
| Read Only | viewer@wallspm.com |

Run the test suite: `cd server && npm test`.

## What's real vs. simulated

The Rule Engine, Audit Engine, Recommendation Engine, Action Workflow Engine,
Health Score calculator, Dashboard Engine, Reporting Engine, Notification
engine, auth/RBAC, and admin panel are fully implemented and exercised by 29
automated tests plus a seeded demo portfolio.

Google (Search, Business Profile, Maps, Reviews), AppFolio, and the listing/
syndication sites (Zillow, Apartments.com, Rent.com, etc.) are integrated
through a common `ListingSourceAdapter` / `PropertyManagementAdapter`
interface (`server/src/integrations/`). No credentials for those third-party
APIs exist in this environment, so each adapter currently ships a
**deterministic mock implementation** that returns realistic, stable data per
property. Swap a mock adapter for a real API client and nothing else in the
system changes — see `docs/ARCHITECTURE.md#integration-adapters`.

## Documentation

- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — **free hosting walkthrough**, plus local dev and production build instructions
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system design, modules, data flow
- [`docs/API.md`](docs/API.md) — REST API reference
- [`docs/DATABASE.md`](docs/DATABASE.md) — schema and entity relationships
- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) — using the application by role
