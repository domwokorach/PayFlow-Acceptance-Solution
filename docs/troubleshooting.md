# Troubleshooting

Problems seen locally, in the hosted demo and in CI, with how to diagnose and fix them. Back to the [README](../README.md). Hosting set-up: [deployment.md](deployment.md).

## Quick reference

| Symptom | Likely cause | Diagnose | Fix |
|---|---|---|---|
| "Payment API unavailable" | Backend down or wrong origin | `curl localhost:3000/api/health`; `docker compose logs backend` | Start the backend; fix `PAYFLOW_API_ORIGIN` (see below) |
| Docker services not running | Build or start failure | `docker compose ps`; `docker compose logs` | `docker compose up -d --build`; free disk with `docker builder prune` |
| Compose stops with "Set PAYFLOW_DEMO_API_KEY in the root .env" | No root `.env` | `ls .env` | `test -f .env \|\| cp .env.example .env` |
| Dashboard 503 "Service is not configured" | Public mode with missing or weak variables | Server log `config_invalid` lists variable names | Set the required variables ([deployment.md](deployment.md)) |
| 502 "rejected the service credentials" | Dashboard and backend `PAYFLOW_DEMO_API_KEY` differ | Compare the two values | Make them equal; recreate containers or redeploy both |
| 504 "Payment API timed out" | Backend slow or waking | Backend logs | Raise `PAYFLOW_API_TIMEOUT_MS` (maximum 25000) |
| Sign-in fails or loops | Wrong credentials or changed secret | Network tab status for `/api/auth/login` | Check the password and secret; clear cookies |
| 429 on login | Throttle (5 failures) | `Retry-After: 900` | Wait 15 minutes |
| Port conflict (3000, 8081) | Another process | `lsof -nP -iTCP:8081 -sTCP:LISTEN` | Stop it, or change the published port |
| Database connectivity | PostgreSQL unhealthy or wrong `DB_*` | `docker compose exec postgres pg_isready -U payflow` | Wait for healthy; check credentials |
| `npm ci` engine error | Wrong Node version | `node -v` | `nvm use` (Node 24) |
| Backend 401 on API calls | Missing or revoked key | `curl -i … -H 'X-Api-Key: …'` | Use the configured key |
| Backend 403 "This API key is read-only" | Read-only (demo) key used for a write | Check which key is in use | Use an operator key |
| `503 Visa sandbox not configured` | Placeholder or empty credentials | Backend logs | Set all three `PAYFLOW_VISA_*` values and enable the provider |
| Payment stuck in `*_PENDING` or `REVIEW_REQUIRED` | Provider outcome unknown | Reconciliation page; `POST …/reconcile` | Reconcile; review manually. Never resubmit |
| Notifications missing after reload | Held in tab memory only | n/a | Expected |
| Failed tests | Environment or code | `npm test`; Docker must run for backend tests | Read the failing assertion; rerun |

## "Payment API unavailable" locally

The message comes from the dashboard proxy (`frontend/lib/server/upstream.ts`) when it cannot reach the backend. In public mode it is shortened to "Payment API unavailable. Please try again shortly."

```bash
docker compose ps                                          # is backend Up? did it restart?
docker compose logs --tail=100 backend                     # Flyway or datasource errors, port clashes
curl -i http://localhost:8081/actuator/health              # expect 200 {"status":"UP"}
curl -s http://localhost:3000/api/health                   # web up, api up or down
docker compose exec frontend printenv PAYFLOW_API_ORIGIN   # http://backend:8081 inside Compose
```

If Docker Desktop is stopped on macOS, run `open -a Docker`, wait for the engine, then retry `docker info`. A dashboard run directly on the host (`npm run dev`) must use `http://localhost:8081`; inside Compose it must use `http://backend:8081`. A backend container marked `unhealthy` usually has a database or configuration error in `docker compose logs backend`.

## Hosted demo (Vercel, Render, Neon)

| Symptom | Check | Fix |
|---|---|---|
| "Payment API offline" on first load after idle | Wait about a minute | Normal free-tier wake-up; the dashboard retries by itself |
| Still offline after 3 minutes | Render logs; `curl <render-url>/actuator/health` | Wrong `DB_URL`, a `-pooler` host, or an exhausted free allowance |
| `/api/health` says `misconfigured` | Vercel variables | A required variable is missing or invalid |
| Startup fails on migrations | Render logs | Use the direct Neon host; check `DB_USER` and `DB_PASSWORD` |
| Demo requests all return 401 | Backend predates V6, or demo key mismatch | Confirm Flyway reports V6, and Render `PAYFLOW_READONLY_KEYS` equals `demo_viewer=<Vercel PAYFLOW_DEMO_VIEWER_API_KEY>`. Deploy the backend first, then Vercel |

Do not add an uptime pinger to keep the free services awake: it uses up the free allowances and defeats the sleep design.

## CI and Jenkins

| Symptom | Likely cause | Fix |
|---|---|---|
| `quality.yml` submodule check fails | `frontend` pin missing, different from the checkout, or the commit is not on the remote | Push the commit, update the pin deliberately, and merge with merge commits |
| E2E image build fails once | Transient network failure on the runner | The script retries once; rerun the job if both attempts fail |
| Tests "did not run" | `verify_reports.py` found fewer tests than the minimum | Open the JUnit report for that job |
| Jenkins checkout fails: "Missing backend/pom.xml…" | The Git remote lacks the backend | `git ls-files \| grep -c '^backend/'` must not be 0 |
| Jenkins preflight fails on Node | The dashboard needs `^24.15.0` with `engine-strict` | Align the agent image with Node 24 |
| Jenkins "no space left on device" | Docker disk image full | `docker builder prune` |
| Jenkins cannot receive GitHub webhooks | Controller is localhost-only | Use a tunnel, or rely on 15-minute polling |
