# Deploying PayFlow (Vercel dashboard + hosted API)

The dashboard (`frontend/`, Next.js) runs on Vercel. The REST API and PostgreSQL (`backend/`, Spring Boot) run separately on
a secured container host and managed database. There is no Docker Compose-to-Vercel bridge: the Vercel server must call the
backend over its public HTTPS origin.

```
Browser ──HTTPS──▶ Vercel (Next.js)  ──HTTPS + X-Api-Key──▶ API (Spring Boot) ──▶ PostgreSQL
          session cookie              server-side only        Visa sandbox creds live here only
```

The browser never sees the API key, the API address's credentials, or Visa credentials. It holds only an HttpOnly
session cookie issued by the dashboard.

## 1. Deploy the API and database

Use a container host that supports the Spring Boot image and a managed PostgreSQL database. Configure the API process with
these backend-only values in the host's secret manager:

| Variable | Hosted value |
|---|---|
| `PORT` | `8081` (or the port assigned by the host) |
| `DB_URL` | Managed PostgreSQL JDBC URL, including `sslmode=require` where supported |
| `DB_USER`, `DB_PASSWORD` | Managed database credentials |
| `PAYFLOW_DEMO_API_KEY` | Random key, at least 32 characters; also set the exact same value in Vercel |
| `PAYFLOW_REQUIRE_STRONG_KEYS` | `true` |
| `PAYFLOW_SEED_DEMO_DATA` | `false` |

Keep the database private to the API service, require TLS for database connections, and enforce HTTPS at the API's public
edge. Restrict inbound API access to the extent supported by the host. The API accepts browser-dashboard requests only through
the Next.js server-side proxy, which adds `X-Api-Key`; never expose that key to browser JavaScript.

After deployment, verify `https://<api-host>/actuator/health` returns HTTP 200 and `{"status":"UP"}`. `/actuator/prometheus`
is not exposed by default. An unauthenticated `GET /api/v1/payments` should return 401. Flyway applies the database migrations
at startup. Do not enable the development demo seeder on hosted data.

### Visa sandbox (backend only)

On the API host only, set `PAYFLOW_VISA_MERCHANT_ID`, `PAYFLOW_VISA_KEY_ID` and `PAYFLOW_VISA_SHARED_SECRET` from the Visa
Acceptance sandbox, then set `PAYFLOW_VISA_ENABLED=true` and redeploy. Never put these in Vercel or any `NEXT_PUBLIC_*`
variable. See the backend Visa configuration documentation before enabling sandbox requests.

## 2. Configure Vercel

Project settings: **Root Directory** is the folder containing `package.json` for the dashboard (`frontend/` in the platform
repo; the repo root if you deploy the dashboard-only repository). Framework preset: Next.js.

Set for **Production and Preview** (Settings → Environment Variables):

| Variable | Value |
| --- | --- |
| `PAYFLOW_API_ORIGIN` | `https://<api-host>` (HTTPS, bare origin; never localhost or a Docker service name) |
| `PAYFLOW_DEMO_API_KEY` | same value as the API's key, 32+ characters |
| `PAYFLOW_DASHBOARD_USER` | operator username (default `operator`) |
| `PAYFLOW_DASHBOARD_PASSWORD` | 14+ characters |
| `PAYFLOW_DEMO_PASSWORD`, `PAYFLOW_DEMO_VIEWER_API_KEY` (optional) | Public read-only demo login. Password is shown on /login, so use a throwaway value. The key must be registered on the API as a **read-only** key (`PAYFLOW_READONLY_KEYS=demo_viewer=<key>` on the backend, plus `PAYFLOW_DEMO_VIEWER_SEED=true` for the synthetic `PayFlow Demo` data) and differ from `PAYFLOW_DEMO_API_KEY`. |
| `PAYFLOW_SESSION_SECRET` | 32+ random characters, different from the password (`openssl rand -base64 36`) |

Mark all as **Sensitive**. With the CLI: `vercel env add PAYFLOW_API_ORIGIN production` (repeat per variable and for `preview`).

Validation is strict and fail-closed. On Vercel (or when `PAYFLOW_PUBLIC_DEPLOYMENT=true`) a missing or weak value makes every
page and API route answer `503 Service is not configured`, and `/api/health` reports `misconfigured`. There is no localhost
or default-key fallback in public mode; those exist only for local development.

## 3. Verify a preview before promoting

1. Push a branch; Vercel builds a preview.
2. `curl https://<preview>/api/health` → `{"status":"ok","web":"up","api":"up"}`.
3. Without signing in, `curl -i https://<preview>/api/payments` → `401`; opening the site redirects to `/login`.
4. Sign in; check Overview, Payments, Merchants, Analytics and Reconciliation load, the header shows **Live**, and a new
   sandbox payment appears without a refresh.
5. Promote: merge to the production branch (or `vercel promote <preview-url>`).

Preview deployments protected by Vercel Authentication need a bypass token for scripted checks (project Deployment Protection).

## 4. Operating notes

- **Live updates.** Vercel functions cannot stream forever. `/api/events/stream` ends the stream cleanly after about 270 s
  (function limit 300 s); the browser reconnects with its last event id and the API replays missed events, so nothing is lost or
  doubled. A short "Reconnecting…" flash is possible at each cycle. If replay is not possible the client refetches everything.
- **Timeouts.** Upstream calls time out after 10 s by default (`PAYFLOW_API_TIMEOUT_MS`, 1–25 s) and return 504. A cold
  Render instance can exceed this on the very first request.
- **Logs.** One JSON line per proxied request: route template, method, status, duration. Never URLs with query strings, ids,
  headers, cookies, bodies, keys or upstream error text.
- **Login rate limiting.** The in-app limiter (5 failures / 15 min per address) is per serverless instance and only a brake.
  Add a Vercel Firewall rule: *Rate limit* `POST /api/auth/login`, e.g. 10 requests / minute per IP.
- **Rotating secrets.** Change `PAYFLOW_SESSION_SECRET` to sign everyone out. Change the API key in Render and Vercel together
  and redeploy both (the API revokes bootstrap keys that are no longer configured).
- **Reading a credential failure.** The dashboard banner names what failed. *Payment API authentication failed* (proxy code
  `upstream_auth`, HTTP 502) means the API answered 401: the key Vercel sends is not registered, or was revoked, on the
  running backend. The proxy log line `upstream_auth_rejected` carries `role` (`operator` = `PAYFLOW_DEMO_API_KEY`, `demo` =
  `PAYFLOW_DEMO_VIEWER_API_KEY`). *Permission denied* (`permission`, 403) means the key is valid but read-only for a write.
  *Payment API offline* is a network failure or timeout. Check in this order: the backend serves the current commit (Flyway
  must report V6), Render `PAYFLOW_DEMO_API_KEY` equals Vercel `PAYFLOW_DEMO_API_KEY`, Render `PAYFLOW_READONLY_KEYS` is
  `demo_viewer=<the Vercel PAYFLOW_DEMO_VIEWER_API_KEY>`. Deploy the backend first and Vercel second: a frontend that sends a
  viewer key to a backend that predates V6 gets 401 for every demo request.
- **Health checks.** Point an uptime monitor at `https://<dashboard>/api/health` (200 only when the API is up).

## Security model and what remains

Implemented for the public dashboard: signed HttpOnly session cookie (`__Host-` prefixed, Secure, SameSite=Lax, 8 h);
constant-time credential checks; every API route authenticated server-side; an allowlist of the backend routes the browser may
use (actuator, key and future admin routes are unreachable); same-origin checks on every mutation and on login; request size
limits; headers rebuilt from scratch so no browser header reaches the API; backend 5xx bodies and credential errors never
shown to users; a metrics-free public API. Merchant isolation is enforced by the API: every query is scoped to the merchant
that owns the server-held key, and the browser can never choose a merchant or supply a key.

Not implemented, and required before this is more than a single-operator sandbox: per-user accounts (OIDC) and roles, multiple
merchants behind separate logins, an audit trail of dashboard sign-ins, network-level restriction of the API to the dashboard,
DDoS/WAF tuning, and an external security review. Do not use real card data; this is not PCI certified.

---

# Free-tier hosting: Render, Neon and Vercel

This is the configuration behind the live demo, at $0 per month. It was moved here from the README. The hosted architecture is shown in [ARCHITECTURE.md](../ARCHITECTURE.md#11-cloud-deployment-architecture).

**Why not Vercel containers for the API?** The API needs, in one process: the 15-second SSE heartbeat and in-memory event stream (`EventStream`), the scheduled Visa reconciler (`PendingReconciler`) and a long-lived JVM with Flyway and JDBC start-up. A request-scoped, scale-to-zero container model does not run that background work between requests, and an in-memory event stream breaks across several instances. Render's free tier runs the existing `backend/Dockerfile` as an ordinary long-lived process. Verify provider limits before relying on them; they change.

**What "free" means.** Render Free web services sleep after about 15 minutes without traffic and take about a minute to wake (JVM start); they have 512 MB RAM and a monthly instance-hour allowance. Neon Free has about 0.5 GB storage, suspends after about 5 minutes idle and has a monthly compute allowance. Both providers can change terms: check their pricing pages and never add a payment method. If an allowance runs out the service pauses rather than bills. This is suitable for a demo or sandbox, not live payments.

## Cold starts and retries, by layer

- **Database.** The backend retries Flyway's first connection for about 50 seconds (`DB_CONNECT_RETRIES`, `DB_CONNECT_RETRY_INTERVAL`), waits up to 30 seconds for a suspended Neon database, and recycles pooled connections after 4 minutes, before Neon drops them.
- **Reconciler.** Polls every 10 minutes on the free setup (`PAYFLOW_RECONCILER_INTERVAL_MS`, 30 seconds locally) so an idle database can suspend. Pending Visa operations are confirmed with some delay, and only while the API is awake.
- **Dashboard.** Shows "Payment API offline", keeps the last confirmed figures labelled as possibly stale, retries with back-off, polls every 15 seconds while the live stream is down, and recovers on its own. It never invents data.
- **CI.** Every post-deploy check waits and retries for several minutes.

## One-time manual setup

1. **Neon** (Free plan). Create a project and database. In *Connect*, turn **off** "Connection pooling" and copy the **direct** host (no `-pooler` in the name; Flyway needs a direct connection). Build `DB_URL=jdbc:postgresql://<host>/<database>?sslmode=require`, plus `DB_USER` and `DB_PASSWORD`.
2. **Render** (Free instance type). *New > Blueprint*, select the repository; [`render.yaml`](../render.yaml) declares only a `free` plan. Enter the `sync: false` secrets: `DB_URL`, `DB_USER`, `DB_PASSWORD`, `PAYFLOW_DEMO_API_KEY` (`openssl rand -base64 36`), `PAYFLOW_READONLY_KEYS`, and, for the optional sandbox provider, `PAYFLOW_VISA_MERCHANT_ID`, `PAYFLOW_VISA_KEY_ID`, `PAYFLOW_VISA_SHARED_SECRET`. Confirm the summary shows no paid items. Copy the service URL and the *Settings > Deploy Hook* URL.
3. **Vercel** (Hobby, Production environment): the variables in section 2 above, plus `PAYFLOW_API_TIMEOUT_MS=25000` so a waking API has time to answer. Never prefix them with `NEXT_PUBLIC_`.
4. **GitHub** (*Settings > Secrets and variables > Actions*): secrets `RENDER_DEPLOY_HOOK_URL` and `PAYFLOW_SMOKE_API_KEY`; variables `PAYFLOW_API_URL` and `PAYFLOW_WEB_URL`; an environment named `production`.

```bash
# Names only. Real values live in Render, Vercel and GitHub, never in Git.
# Render:  DB_URL DB_USER DB_PASSWORD PAYFLOW_DEMO_API_KEY PAYFLOW_READONLY_KEYS PAYFLOW_VISA_MERCHANT_ID PAYFLOW_VISA_KEY_ID PAYFLOW_VISA_SHARED_SECRET
# Vercel:  PAYFLOW_API_ORIGIN PAYFLOW_DEMO_API_KEY PAYFLOW_API_TIMEOUT_MS PAYFLOW_DASHBOARD_USER PAYFLOW_DASHBOARD_PASSWORD PAYFLOW_SESSION_SECRET
#          (demo account) PAYFLOW_DEMO_USER PAYFLOW_DEMO_PASSWORD PAYFLOW_DEMO_VIEWER_API_KEY
# GitHub:  secrets RENDER_DEPLOY_HOOK_URL PAYFLOW_SMOKE_API_KEY; variables PAYFLOW_API_URL PAYFLOW_WEB_URL
```

The Visa gateway is fixed to `https://apitest.visaacceptance.com`, and the backend refuses weak keys (`PAYFLOW_REQUIRE_STRONG_KEYS=true`).

## Automated deployment

[`deploy.yml`](../.github/workflows/deploy.yml) runs on every push to `master`: backend and frontend tests (reusing `checks.yml`), a Docker build that boots the image against PostgreSQL and waits for `/actuator/health`, the Render deploy hook, a wait for `UP`, then smoke tests (an unauthenticated request gets 401; authenticated payments and summary reads return 200; the dashboard's `/api/health` reports `"api":"up"`). Render builds the image on its own free capacity and keeps the old instance until the new one passes its health check. Vercel redeploys the dashboard from its Git integration.

## Rollback

- **Backend:** Render > payflow-api > Events > an earlier successful deploy > *Rollback*. Migrations are forward-only; avoid rolling back across one.
- **Dashboard:** Vercel > Deployments > an earlier production deployment > *Promote*.
- **Code:** `git revert` on `master`; the pipeline redeploys. Data lives in Neon, so redeploys do not lose it; the free plan's restore window is short.

## Environment files (local)

| File | Used by | Values |
|---|---|---|
| Root `.env` (from [`.env.example`](../.env.example)) | Docker Compose interpolation; also loaded by `npm run dev` | Shared `PAYFLOW_DEMO_API_KEY`, optional dashboard sign-in settings, `DB_PASSWORD` |
| `backend/.env` (from `backend/.env.example`) | Backend container only | Optional Visa sandbox credentials and backend-only settings |
| `frontend/.env.local` | Direct `cd frontend && npm run dev` | Optional overrides, loaded last. Use `http://localhost:8081` for a backend running on the host |
| `frontend/.env.example` | Vercel set-up reference | Production dashboard variables |

`PAYFLOW_DEMO_API_KEY` must be identical for the backend and the dashboard. Compose passes it to those two services, not to PostgreSQL. Visa credentials are never included in the frontend build context. Synthetic payment history is not enabled by Compose (`PAYFLOW_SEED_DEMO_DATA=false`).
