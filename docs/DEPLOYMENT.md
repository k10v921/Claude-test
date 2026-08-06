# Deployment Guide

## Free hosting: Render + Neon

This gets the whole app — UI and API together — live on the internet at
**$0/month**, no credit card required on either service's free tier. Two
accounts, about 10 minutes.

Why this combination: the server (`server/src/app.ts`) serves the built
React app itself, so it's one deployable web service, not two — and Render
Blueprints (`render.yaml` at the repo root) turn that into a few clicks.
Neon gives a free Postgres database that persists indefinitely (it
auto-suspends after inactivity and wakes on the next connection — it does
not get deleted, unlike some "free trial" database offers).

**Trade-off to know going in**: Render's free web service tier spins the
app down after ~15 minutes with no traffic and takes 30-60 seconds to wake
back up on the next request. Fine for a demo, portfolio review, or
low-traffic internal tool; not for something that needs to always respond
instantly. If that matters, a paid Render tier (or any other host) removes
the sleep with no code changes.

### 1. Create the free database (Neon)

1. Go to [neon.tech](https://neon.tech) → sign up free (GitHub login is
   fastest) → **Create a project**. Any region/name is fine.
2. On the project dashboard, copy the **connection string** — it looks
   like `postgresql://user:password@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`.
   Keep this tab open; you'll paste it into Render next.

### 2. Deploy the app (Render)

1. Push this repo to your own GitHub account if it isn't already there
   (Render deploys from a GitHub repo you control).
2. Go to [render.com](https://render.com) → sign up free → **New +** →
   **Blueprint**.
3. Connect your GitHub account and select this repository. Render finds
   `render.yaml` at the repo root automatically and shows you the one
   service it defines (`pvip`).
4. Pick the branch to deploy (the one with this code — merge to `main`
   first if you want Render to track `main` going forward).
5. When prompted for environment variables, paste the Neon connection
   string from step 1 into **DATABASE_URL**. `JWT_SECRET` is generated for
   you automatically — leave it as-is.
6. Click **Apply**. Render will build and deploy — watch the log; the
   first build takes a few minutes (installs both `web/` and `server/`
   dependencies, builds the React app, compiles the API, then runs
   `prisma migrate deploy` before starting).
7. When it's live, Render gives you a URL like
   `https://pvip-xxxx.onrender.com`. Open it — you'll land on the login
   page.

### 3. Load the demo portfolio (optional, one time)

The deployed database starts empty — no users, no properties. To load the
same demo data used locally (6 role-based accounts, a 12-property
portfolio, initial audits already run), open a shell against the running
service from the Render dashboard (**Shell** tab on the service page) and
run:

```bash
cd server && npm run seed
```

Alternatively, create your first Administrator account directly: use the
API to hit `POST /api/admin/users`... except that endpoint itself requires
an existing Administrator. For a brand-new deployment, running `npm run
seed` once is the simplest path to a working login — after that, sign in
as `admin@wallspm.com` / `password123` and **change that password by
creating your own admin user and disabling the seeded one** (Admin →
Users), since the seed credentials are public (they're in this repo's
README).

### That's it

You now have a real URL you can share, backed by a real Postgres database,
running the full app — dashboards, audits, recommendations, workflow,
reports, admin — for free. To redeploy after future code changes, push to
the branch Render is tracking; it redeploys automatically.

---

## Local development

```bash
cd server && cp .env.example .env && npm install
# DATABASE_URL in .env defaults to a local Postgres instance —
# install Postgres locally, or point it at a free Neon branch instead.
npx prisma migrate dev
npm run seed      # optional demo data
npm run dev        # http://localhost:4000 (API only)

cd web && npm install
npm run dev         # http://localhost:5173, proxies /api to :4000 — use this for UI dev
```

For local development, running the API and web dev servers separately
(as above) gives you Vite's hot reload. To test the *exact* thing that
gets deployed — one process serving both — build and run it as
production does (see below).

## Environment variables (`server/.env`)

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | Postgres connection string | `postgresql://postgres:postgres@localhost:5432/pvip` (local) or a Neon/Supabase connection string |
| `JWT_SECRET` | Signing secret for auth tokens — **must** be a long random value in production | Render's blueprint generates this for you; set your own long random string for any other host |
| `JWT_EXPIRES_IN` | Token lifetime | `12h` |
| `PORT` | API listen port | `4000` (Render sets this automatically; only needed for local dev) |

## Production build (any host)

`render.yaml` encodes exactly this sequence — read it if you're deploying
somewhere other than Render:

```bash
# Build
cd web && npm ci && npm run build          # -> web/dist
cd ../server && npm ci && npx prisma generate && npm run build   # -> server/dist

# Run (migrates, then starts — serves both the API and the built web app)
cd server && npm run start:prod
```

The server auto-detects `web/dist` (`src/app.ts`) and serves it as a static
SPA with client-side-routing fallback, alongside `/api/*` — no reverse
proxy or second service needed. This is what makes the Render Blueprint a
single free web service instead of a frontend host + a backend host.

If you'd rather split them anyway (e.g. a separate CDN for the frontend):
`web/dist` is a plain static bundle deployable to any static host, and the
API is a plain Node/Express process — just set the API server's CORS
origin to the frontend's domain and point `web/src/api/client.ts` at an
absolute API URL instead of relative `/api` paths.

## Database at scale

Every query that lists or filters by property, status, priority, or audit
run already goes through an indexed column (see `docs/DATABASE.md`), so
growing past a free-tier database's limits (Neon's free tier is 0.5 GB
storage) is a matter of upgrading the Postgres plan, not a schema rewrite.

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

On Render's free tier specifically, a sleeping service can't run a
scheduled job on its own — you'd need an external scheduler (e.g. a free
[cron-job.org](https://cron-job.org) ping to the audit endpoint) to both
wake the service and trigger the audit.

## Going live with real integrations

Every third-party data source (Google, AppFolio, listing sites) is mocked
in this build — see `docs/ARCHITECTURE.md#integration-adapters`. To connect
real APIs:

1. Obtain credentials (Google Cloud project + API keys for Search/Places/
   Business Profile; an AppFolio API key/client ID; partner API access or
   feed credentials for each listing site).
2. Add them as environment variables (locally in `server/.env`; on Render,
   in the service's Environment tab).
3. Implement each real adapter against `ListingSourceAdapter` /
   `PropertyManagementAdapter` (`server/src/integrations/types.ts`).
4. Swap the mock adapter for the real one in
   `server/src/integrations/registry.ts`.

No changes are needed in the Rule Engine, Audit Engine, Recommendation
Engine, or any route — they only depend on the adapter interfaces.

## Health checks

`GET /health` (unauthenticated, no `/api` prefix) returns `{ "status": "ok"
}` — Render's blueprint already points its health check at this path.
