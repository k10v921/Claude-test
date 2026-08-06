# Deployment Guide

## Local development

```bash
cd server && cp .env.example .env && npm install
npx prisma migrate deploy
npm run seed      # optional demo data
npm run dev        # http://localhost:4000

cd web && npm install
npm run dev         # http://localhost:5173, proxies /api to :4000
```

## Environment variables (`server/.env`)

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | Prisma connection string | `file:./dev.db` (SQLite) or `postgresql://user:pass@host:5432/pvip` |
| `JWT_SECRET` | Signing secret for auth tokens — **must** be a long random value in production | (generate one, don't reuse the dev default) |
| `JWT_EXPIRES_IN` | Token lifetime | `12h` |
| `PORT` | API listen port | `4000` |

## Production build

```bash
# API
cd server
npm ci
npx prisma migrate deploy
npm run build      # compiles src/ -> dist/
npm start            # runs dist/index.js

# Web
cd web
npm ci
npm run build       # outputs web/dist — a static bundle
```

`web/dist` is a static SPA: serve it from any static host (S3+CloudFront,
Netlify, Vercel, nginx, etc.). Point it at the API by either:

- Reverse-proxying `/api/*` to the API server from the same origin
  (mirrors the Vite dev proxy — recommended, avoids CORS entirely), or
- Setting the API server's CORS origin to the web app's domain and having
  the web app call an absolute API URL (requires a small change to
  `web/src/api/client.ts`'s base path).

## Database at scale

The schema ships on SQLite for zero-config local use. For the PRD's
"support 10,000+ properties" target (§18), switch to Postgres — see
`docs/DATABASE.md#switching-to-postgres`. Every query that lists or filters
by property, status, priority, or audit run already goes through an indexed
column, so this is a connection-string change plus a migration, not a
rewrite.

## Running audits in production

`POST /api/audits/run-portfolio` runs the whole portfolio synchronously and
is intended to be triggered by a scheduler (cron, a cloud scheduler job,
etc.) hitting the API with an administrator token — e.g. nightly. Because
per-property failures are isolated (`runPortfolioAudit` in
`auditEngine.ts`), a single bad property/adapter response never blocks the
rest of the portfolio. For very large portfolios, consider moving this to a
background job queue rather than a single synchronous HTTP request; the
audit logic itself (`runAuditForProperty`) has no dependency on being
called from an HTTP handler and can be invoked directly from a worker.

## Going live with real integrations

Every third-party data source (Google, AppFolio, listing sites) is mocked
in this build — see `docs/ARCHITECTURE.md#integration-adapters`. To connect
real APIs:

1. Obtain credentials (Google Cloud project + API keys for Search/Places/
   Business Profile; an AppFolio API key/client ID; partner API access or
   feed credentials for each listing site).
2. Add them to `server/.env`.
3. Implement each real adapter against `ListingSourceAdapter` /
   `PropertyManagementAdapter` (`server/src/integrations/types.ts`).
4. Swap the mock adapter for the real one in
   `server/src/integrations/registry.ts`.

No changes are needed in the Rule Engine, Audit Engine, Recommendation
Engine, or any route — they only depend on the adapter interfaces.

## Health checks

`GET /health` (unauthenticated, no `/api` prefix) returns `{ "status": "ok"
}` — use it for load balancer / container orchestrator liveness checks.
