<p align="center">
  <img src="docs/logo-readme.png" alt="PayFlow Acceptance Solution" width="320">
</p>

<h1 align="center">PayFlow Acceptance Solution</h1>

<p align="center">
  A sandbox payment-acceptance platform: a Next.js operations dashboard, a Spring Boot payments API with a double-entry ledger, an optional Visa Acceptance sandbox integration, and a Jenkins CI pipeline.
</p>

<p align="center">
  <img alt="Environment" src="https://img.shields.io/badge/environment-sandbox-orange">
  <img alt="CI/CD" src="https://img.shields.io/badge/CI%2FCD-GitHub%20Actions%20%2B%20Jenkins-2088FF?logo=githubactions&logoColor=white">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-4.1.2-6DB33F?logo=springboot&logoColor=white">
  <img alt="Java" src="https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white">
  <img alt="Licence" src="https://img.shields.io/badge/licence-proprietary-lightgrey">
</p>

<p align="center">
  <strong>Live workflow status</strong> (GitHub updates these from the latest <code>master</code> run):<br>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/deploy.yml"><img alt="Deploy backend" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/deploy.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/quality.yml"><img alt="Quality reports" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/quality.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/e2e.yml"><img alt="Payment lifecycle E2E" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/e2e.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/security.yml"><img alt="Security" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/security.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/production-health.yml"><img alt="Production health" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/production-health.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/publish-images.yml"><img alt="Publish container images" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/publish-images.yml/badge.svg?branch=master"></a>
</p>

<p align="center">
  <sub>
    <strong>Workflow badges above are live; the technology badges are static labels.</strong>
    A workflow badge reads "no status" until that workflow has run on <code>master</code>. Passing means that workflow's latest <code>master</code> run succeeded; it is not a security certification.
    Test counts and coverage are recorded with links to the runs in <a href="#github-actions-pipeline">GitHub Actions pipeline</a>. The Jenkins pipeline is separate (see <a href="#jenkins-cicd-pipeline">Jenkins CI/CD Pipeline</a>).
    GitHub repository: <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution">domwokorach/PayFlow-Acceptance-Solution</a>.
  </sub>
</p>

> **Sandbox only.** All payments are simulated, or sent to the Visa Acceptance **test** environment with test credentials. No real money moves. PayFlow is an independent portfolio project: it is **not** an official Visa product, is **not affiliated with or endorsed by Visa**, and holds **no** PCI DSS, SOC 2, ISO 27001 or GDPR certification. Never enter real card data.

## Table of Contents

1. [Repository status (read first)](#repository-status-read-first)
2. [Project overview](#project-overview)
3. [Features and functionality](#features-and-functionality)
4. [Technology stack](#technology-stack)
5. [System architecture](#system-architecture)
6. [Repository structure](#repository-structure)
7. [Installation and getting started](#installation-and-getting-started)
8. [Environment variables](#environment-variables)
9. [Docker infrastructure](#docker-infrastructure)
10. [GitHub Actions pipeline](#github-actions-pipeline)
11. [Jenkins CI/CD Pipeline](#jenkins-cicd-pipeline)
12. [Testing and quality assurance](#testing-and-quality-assurance)
13. [API documentation](#api-documentation)
14. [Payment processing and transaction lifecycle](#payment-processing-and-transaction-lifecycle)
15. [UI/UX and design](#uiux-and-design)
16. [Security and compliance](#security-and-compliance)
17. [Troubleshooting](#troubleshooting)
18. [Development and contribution](#development-and-contribution)
19. [Roadmap and project status](#roadmap-and-project-status)
20. [Licence and copyright](#licence-and-copyright)

---

## Repository status (read first)

The platform source is held in one root checkout, with the Next.js dashboard retained as a nested Git repository.

| Component | Where it is | Verified how |
|---|---|---|
| **Dashboard (Next.js)** | `frontend/`, the active nested Git repository. The repository root also holds an older dashboard copy; Docker Compose uses `frontend/`. | Source and package scripts in `frontend/`. |
| **Backend and local infrastructure** | `backend/`, root `docker-compose.yml`, root `Jenkinsfile` and `infrastructure/ci/`. Backend and CI source were restored from the repository's local Jenkins snapshot. | Compose builds from source; Flyway applies migrations on backend startup. |
| **Jenkins screenshot** | `docs/images/jenkins-ci-cd-pipeline.{webp,png}` | Viewed. |

The root `app/`, `lib/`, `components/` and `tests/` are a legacy dashboard copy. Use `frontend/` for the maintained dashboard, its Docker image, tests and Vercel deployment.

## Project overview

**PayFlow Acceptance Solution** is a payment-acceptance sandbox. It lets an operator authorise, capture and refund card payments for a merchant, watch the transactions arrive live, reconcile them against a ledger, and inspect provider health, all without touching real funds.

**Problem it addresses.** Payment acceptance is hard to get right: requests are retried, networks time out, providers return "pending", and money records must stay balanced. PayFlow demonstrates how to handle those cases deliberately: idempotent writes, state transitions in one database transaction, a balanced ledger, read-only reconciliation of unknown provider outcomes, and per-merchant isolation.

**What it does**

- **Payment processing.** Create (authorise), capture and refund payments through a REST API. Amounts are integer minor units (GBP pence in the demo).
- **Merchant management.** List merchants and edit a merchant's display name, contact email and business name. Merchants are isolated from each other by API key.
- **Provider integrations.** A built-in `SIMULATED` provider, and an optional `VISA_SANDBOX` provider that calls the Visa Acceptance test API (`https://apitest.visaacceptance.com`) with a fixed published test-card fixture.
- **Dashboard and analytics.** Live payment table, volume, success versus decline, refund trend, status breakdown, provider health and a reconciliation report.

**Target users and use cases.** Engineers and reviewers evaluating payment-system design; developers prototyping against a payments API; and the repository owner as a software-engineering and DevOps portfolio piece.

**Sandbox and production-readiness limits.** It is not production-ready. There is no real settlement or payout, no real card data handling, no multi-user roles, and no external security assessment. See [Security and compliance](#security-and-compliance) and [Known limitations](#known-limitations).

**Objectives.** Show correct payment-state handling, clean API design, a tested dashboard, containerised delivery, and a CI pipeline with quality gates.

## Features and functionality

Status key: **Implemented** (verified in source), **Partial**, **Planned**. Paths are relative to the platform root.

| Feature | Status | Purpose and implementation | Source |
|---|---|---|---|
| Dashboard overview | Implemented | KPI cards and charts from `GET /api/v1/dashboard/summary`. | `frontend/app/page.tsx`, `frontend/lib/summary.ts` |
| Payments | Implemented | Searchable, filterable table (status, 7/30 days), detail drawer, create, capture, refund, CSV export. | `frontend/app/payments/page.tsx`, `frontend/components/payments/` |
| Payment processing | Implemented | Authorise, capture, partial and full refund; idempotent; ledger entries on capture and refund. | `backend/.../core/PaymentService.java`, `Ledger.java`, `Idempotency.java` |
| Transaction status monitoring | Implemented | Status chips, and live updates over Server-Sent Events with resume and a resync fallback. | `frontend/lib/live.ts`, `frontend/app/api/events/stream/route.ts`, `backend/.../events/` |
| Merchants | Implemented | Merchant list with volume and success rate; edit profile dialog. | `frontend/app/merchants/page.tsx`, `frontend/components/merchants/EditMerchantDialog.tsx`, `backend/.../api/MerchantController.java` |
| Merchant onboarding | **Not implemented** | There is no create-merchant endpoint or UI. Merchants and their API keys are registered at backend start-up from `PAYFLOW_DEMO_API_KEY` and `PAYFLOW_BOOTSTRAP_KEYS`. `PAYFLOW_READONLY_KEYS` (`merchantId=key`) registers keys that can only read: the security layer returns 403 for any non-GET/HEAD/OPTIONS request from them. The public demo login uses one, bound to the `PayFlow Demo` merchant, whose synthetic payments `PAYFLOW_DEMO_VIEWER_SEED=true` creates. | `backend/.../security/ApiKeyBootstrap.java` |
| Connections (Connectors) | Implemented | Lists providers with health derived from persisted provider operations. | `frontend/app/connectors/page.tsx` |
| Analytics | Implemented | Volume, success versus decline, refunds, status and hourly activity charts (Recharts). | `frontend/app/analytics/page.tsx`, `frontend/components/charts/charts.tsx`, `frontend/lib/analytics.ts` |
| Reconciliation | Implemented | Payments awaiting the provider or review, ledger balance and discrepancy checks; per-payment reconcile for Visa sandbox payments. | `frontend/app/reconciliation/page.tsx`, `backend/.../core/ReconciliationService.java` |
| Developers page | Implemented | Endpoint reference with copyable examples. | `frontend/app/developers/page.tsx` |
| Notifications | Implemented | Toasts plus a notification centre (types: success, error, warning, info; categories: payment, merchant, provider, dashboard, account, system). Held in the browser tab's memory only; not stored on the server. | `frontend/components/notifications/`, `frontend/lib/notifications/` |
| Authentication | Implemented (dashboard only) | Single operator account, signed-cookie session, login rate limit. Required in public deployments. Not an OAuth2/OIDC or multi-user system. | `frontend/proxy.ts`, `frontend/lib/server/`, `frontend/app/login/`, `frontend/app/api/auth/` |
| API authentication | Implemented | Per-merchant API keys, stored as SHA-256 digests, revocable. | `backend/.../security/` |
| Session management | Implemented | HMAC-SHA-256 signed cookie, 8-hour lifetime, `HttpOnly`, `SameSite=Lax`, `Secure` and `__Host-` prefix in public mode. | `frontend/lib/server/session.ts` |
| Error handling | Implemented | Backend returns `{"error": …}` (plus `fields` for validation); the proxy hides upstream 5xx bodies and shows "Payment API unavailable" when the backend is unreachable. | `backend/.../api/ApiExceptionHandler.java`, `frontend/app/api/[...path]/route.ts`, `frontend/components/ui/ApiError.tsx` |
| Real-time updates | Implemented | Transactional outbox (`domain_events`) feeds an SSE stream; heartbeats every 15 s; client reconnects with back-off. | `backend/src/main/resources/db/migration/V3__domain_events_audit.sql`, `frontend/lib/live.ts` |
| Responsive design | Partial | Collapsible navigation and MUI responsive layout. Not verified on a device matrix. | `frontend/components/shell/AppShell.tsx` |
| Accessibility | Partial | Colour contrast is unit-tested; focus rings and ARIA labels are present. No automated accessibility audit (axe, Lighthouse) is configured. | `frontend/tests/contrast.test.ts`, `frontend/lib/theme.ts` |
| Animated icons | Implemented | Motion-driven notification icons and animated count-up metrics. | `frontend/components/notifications/icons/`, `frontend/hooks/useCountUp.ts` |
| Light and dark modes | Implemented | MUI colour schemes with a header toggle. | `frontend/lib/theme.ts`, `frontend/components/shell/AppShell.tsx` |
| Settlement and payouts | **Not implemented** | The ledger records capture and refund journals only. No settlement file, payout or bank transfer exists. | — |
| Webhooks, OAuth2/OIDC, RBAC | **Planned** | See [roadmap](#roadmap-and-project-status). | `docs/roadmap.md` (snapshot) |

## Technology stack

Versions are taken from `frontend/package.json` and `frontend/package-lock.json` (as installed, via `npm ls`), `backend/pom.xml`, the Dockerfiles and Compose files in the snapshot. Frontend ranges in `package.json` use `^`; the "Installed" column is what the lockfile resolved on 2026-11-27.

| Category | Technology | Version | Source |
|---|---|---|---|
| Languages | TypeScript | 5.9.3 | `frontend/package.json` |
| | Java | 21 | `backend/pom.xml` |
| Frontend framework | Next.js (App Router, Turbopack) | 16.4.6 | `frontend/package.json` |
| | React / React DOM | 19.3.1 | lockfile |
| UI components | Material UI (`@mui/material`, icons, Next.js integration) | 9.5.0 | `frontend/package.json` |
| Styling and animation | Emotion | 11.14.x | `frontend/package.json` |
| | Motion | 14.14.0 | `frontend/package.json` |
| | Inter variable font (`@fontsource-variable/inter`) | ^5.3.0 | `frontend/package.json` |
| Charts and icons | Recharts / lucide-react | 3.10.1 / 1.73.0 | `frontend/package.json` |
| Data fetching | TanStack Query | 5.107.1 | `frontend/package.json` |
| Backend framework | Spring Boot (Web MVC, JDBC, Validation, Security, Actuator) | 4.1.2 | `backend/pom.xml` |
| Database | PostgreSQL | 17 (`postgres:17-alpine`) | `docker-compose.yml` |
| Migrations | Flyway (`V1`–`V5`) | managed by Spring Boot | `backend/src/main/resources/db/migration/` |
| External API | Visa Acceptance sandbox (`apitest.visaacceptance.com`), JWT (HS256 shared secret) | — | `backend/.../visa/` |
| Observability | Micrometer + Prometheus, OpenTelemetry (OTLP) | — | `backend/pom.xml` |
| Frontend testing | Vitest, Testing Library, jsdom, V8 coverage | 3.2.7, 16.3.3, 31.x, 3.2.7 | `frontend/package.json` |
| Backend testing | JUnit 5, Mockito, Spring Boot Test, Testcontainers, JaCoCo | JaCoCo 0.8.13 | `backend/pom.xml` |
| Linting | ESLint, `eslint-config-next`, `tsc --noEmit` | 9.39.5 | `frontend/package.json` |
| Containers | Docker, Docker Compose | Maven 3.9.11 + Temurin 21 (build), Node 24-alpine (`frontend/Dockerfile`) | Dockerfiles |
| CI/CD | Jenkins declarative pipeline and GitHub Actions | — | `Jenkinsfile`, `.github/workflows/checks.yml` |
| Security tooling | gitleaks, Trivy (required on Jenkins agent) | — | `JENKINS.md` |
| Design tools | Figma | **No Figma file or link exists in the repository.** Design is implemented as MUI theme tokens. | `frontend/lib/theme.ts` |

## System architecture

The browser never talks to the backend or holds an API key. It calls same-origin `/api/*` routes on the Next.js server, which checks the session, applies an allowlist, adds the backend API key and forwards the request.

```mermaid
flowchart LR
  subgraph Client
    B[Browser]
  end
  subgraph Frontend["Next.js server :3000"]
    PX[proxy.ts page gate]
    AUTH["/api/auth/*"]
    API["/api/[...path] proxy"]
    SSE["/api/events/stream"]
    HLT["/api/health"]
  end
  subgraph Backend["Spring Boot API :8081"]
    SEC[API-key filter]
    CTRL[Controllers /api/v1]
    SVC[Payment, Merchant, Dashboard, Reconciliation services]
    LED[Ledger + Idempotency]
    EVT[Event outbox + SSE]
    VIS[Visa workflow + reconciler]
  end
  DB[(PostgreSQL 17)]
  VISA[(Visa Acceptance sandbox)]

  B --> PX
  B --> AUTH
  B --> API
  B --> SSE
  API -- "X-Api-Key" --> SEC
  SSE -- "X-Api-Key" --> SEC
  HLT -- "/actuator/health" --> Backend
  SEC --> CTRL --> SVC
  SVC --> LED --> DB
  SVC --> EVT --> DB
  SVC --> VIS -- "HTTPS, JWT" --> VISA
  VIS --> DB
```

**Request flow.** (1) The browser sends `POST /api/payments` with an `Idempotency-Key`. (2) The proxy verifies the session cookie, checks the method and path against an allowlist, checks same-origin for mutations, limits the body to 16 KiB and rebuilds the headers from scratch. (3) The backend authenticates the API key, resolves the merchant, validates the body and runs the state change and ledger write in one database transaction. (4) The response returns through the proxy. Upstream 5xx bodies are replaced with a generic error; 4xx bodies (validation messages) pass through.

**Live updates.** State changes write a row to `domain_events` in the same transaction. The backend streams rows to the merchant over SSE. The browser's `connectLive` client reconnects with the last event id; if the backend cannot replay, the client refetches everything.

**There is no separate API gateway service.** The Next.js proxy fills that role. Authentication for the dashboard is the signed session; authentication for the API is the per-merchant API key.

### CI/CD architecture

```mermaid
flowchart LR
  DEV[Developer] -->|push or poll| REPO[(Git repository)]
  REPO --> JC["Jenkins controller<br/>0 executors"]
  JC -->|websocket, low-privilege user| AG["Agent payflow-agent<br/>JDK 21, Maven, Node, Docker CLI, gitleaks, Trivy"]
  AG -->|mutual TLS :2376| DIND["Docker-in-Docker daemon<br/>Testcontainers + e2e stack"]
  AG --> RES[JUnit, coverage and scan reports]
```

## Repository structure

Platform layout. A file-by-file description is in [`docs/repository-structure.md`](docs/repository-structure.md).

```text
.
├── frontend/                      # Next.js dashboard (nested Git repo, newest)
│   ├── app/                       # Routes: /, payments, merchants, connectors, analytics,
│   │   │                          #   reconciliation, developers, settings, login
│   │   └── api/                   # auth/{login,logout,session}, health, events/stream, [...path] proxy
│   ├── components/                # shell, payments, merchants, notifications, charts, ui, auth
│   ├── hooks/                     # useCountUp, useNotification
│   ├── lib/                       # api client, live updates, analytics, theme, types
│   │   └── server/                # config, session, policy, upstream, login-limit, log (server-only)
│   ├── tests/                     # 12 Vitest files
│   ├── proxy.ts                   # Page gate (Next.js proxy)
│   ├── Dockerfile  .env.example  .nvmrc  .npmrc  package.json
│   └── docs/deployment.md         # Vercel deployment notes
├── backend/                       # Spring Boot API, migrations and tests
│   └── src/main/java/dev/payflow/ # api, core, events, infra, model, security, visa
├── infrastructure/
│   └── ci/                        # E2E, coverage/report gates, dependency scan, hygiene
├── docker-compose.yml             # postgres, backend, frontend
├── Jenkinsfile                    # Declarative test pipeline
├── JENKINS.md                     # Jenkins agent and pipeline setup
├── .github/workflows/checks.yml   # GitHub Actions
├── docs/                          # This documentation, logo and screenshots
│   ├── images/                    # payments, merchants, developers, Jenkins screenshot
│   ├── api-reference.md
│   └── repository-structure.md
├── README.md  SECURITY.md  LICENSE.md  COPYRIGHT
└── Dockerfile  .env.example       # Older root-level dashboard copy
```

## Installation and getting started

### System requirements

| Need | Version | Why |
|---|---|---|
| Git | any recent | Clone |
| Node.js and npm | **Node `^24.15.0`**, npm ≥ 10 (`frontend/package.json` `engines`, `engine-strict=true`) | Dashboard |
| Docker Desktop or Docker Engine with Compose v2 | recent | Full stack |
| Java and Maven | JDK 21, Maven 3.9 | Backend without Docker |

Install Node 24 with `nvm install` inside `frontend/` (it reads `.nvmrc`). Works on macOS, Linux and Windows; on Windows use WSL 2 with Docker Desktop for the shell commands, or PowerShell with `Copy-Item` in place of `cp`.

### Clone

```bash
git clone --recurse-submodules https://github.com/domwokorach/PayFlow-Acceptance-Solution.git
cd PayFlow-Acceptance-Solution
```

For an existing checkout, populate the maintained dashboard with `git submodule update --init --depth 1 frontend`.
The root Compose and CI configurations require that directory; the repository now declares it in `.gitmodules`.

### Dashboard only (against an existing API)

```bash
cd frontend
nvm use                  # Node 24
npm ci
npm run dev              # http://localhost:3000
```

The development command loads the platform root `.env` and `.env.local`, followed by `frontend/.env` and
`frontend/.env.local` (the frontend-local files take precedence). This lets the maintained dashboard use the same
`PAYFLOW_DEMO_API_KEY` as the backend without copying a secret into source or browser code. When the backend is running
directly on the Mac, use `PAYFLOW_API_ORIGIN=http://localhost:8081`. The browser still talks only to the same-origin
Next.js proxy; the API key remains server-side.

### Full stack with Docker Desktop

```bash
# From the platform root. Preserve any existing .env; create it only if it does not exist.
test -f .env || cp .env.example .env
docker info
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Set `PAYFLOW_DEMO_API_KEY` in the root `.env` to the same value configured for the backend. Use a random value for local work rather than a production key. Visa sandbox credentials, when needed, go only in `backend/.env`; Compose does not enable synthetic payment history.
The database schema is created by Flyway at backend startup.

### Verify

```bash
docker compose ps
curl -i http://localhost:8081/actuator/health
curl -i http://localhost:3000/api/health
open http://localhost:3000                              # macOS; use xdg-open on Linux
```

### Stop and restart

```bash
docker compose stop               # keep data
docker compose up -d              # start again
docker compose down               # remove containers, keep the postgres_data volume
```

Do not use `docker compose down -v` for the local stack; it deletes the persistent database volume.

### Production build of the dashboard

```bash
cd frontend && npm run build && npm run start
```

## Environment variables

Keep real values in ignored local env files; never commit them. Do not prefix dashboard variables with `NEXT_PUBLIC_`.

| File | Used by | Values |
|---|---|---|
| Root `.env` | Docker Compose interpolation | Shared `PAYFLOW_DEMO_API_KEY`, optional dashboard login settings and local `DB_PASSWORD`. |
| `backend/.env` | Backend container only | Optional Visa sandbox credentials and backend-only settings. Create from `backend/.env.example`. |
| Root `.env.local` | Direct `cd frontend && npm run dev` | Local overrides for the dashboard proxy. The existing root file is loaded automatically after `.env`. |
| `frontend/.env.local` | Direct `cd frontend && npm run dev` | Optional frontend-specific overrides, loaded last. Use `http://localhost:8081` for a backend running on macOS. |
| `frontend/.env.example` | Vercel setup reference | Production frontend variables. Set `PAYFLOW_API_ORIGIN` to the secured hosted API's HTTPS origin. |

`PAYFLOW_DEMO_API_KEY` must be the same on the backend and dashboard. For direct frontend development, `npm run dev`
loads the root values without printing them; a value in `frontend/.env.local` overrides the root and therefore must still
match. Compose passes the root key to those two services, not PostgreSQL. Database credentials are passed only to
PostgreSQL and the backend. Visa credentials are read from `backend/.env` and never included in the frontend build
context. Set `PAYFLOW_VISA_ENABLED=true` only when valid backend-side sandbox credentials are configured.
`PAYFLOW_SEED_DEMO_DATA` remains `false`; missing transactions are not replaced with synthetic data.

The root `.env.example` and `backend/.env.example` contain safe local defaults/placeholders. Preserve any existing `.env`; do not overwrite it when creating a local copy. For Vercel's required credentials and hosted backend setup, see [`frontend/docs/deployment.md`](frontend/docs/deployment.md).

## Docker infrastructure

Run `docker info` first to confirm Docker Desktop's daemon is available. The root Compose file builds the maintained Next.js app from `frontend/`, the Spring Boot API from `backend/`, and PostgreSQL. All published ports bind to loopback.

| Service | Image / build | Port (host → container) | Volume | Health check | Depends on |
|---|---|---|---|---|---|
| `postgres` | `postgres:17-alpine` | 5432 (Compose network only) | `postgres_data` (persistent) | `pg_isready` | — |
| `backend` | `backend/Dockerfile` (Maven/Java 21) | 8081 → 8081 | — | `/actuator/health` | PostgreSQL healthy |
| `frontend` | `frontend/Dockerfile` (Node 24) | 3000 → 3000 | — | `/api/health` | Backend healthy |

Services use Compose DNS on a private bridge network. The frontend container calls `http://backend:8081`; direct frontend development on macOS calls `http://localhost:8081`. The named PostgreSQL volume is retained by `docker compose down`.

```mermaid
flowchart TD
  H[Host 127.0.0.1] -->|3000| FE[frontend]
  H -->|8081| BE[backend]
  FE -->|http://backend:8081| BE
  BE -->|jdbc postgres:5432| PG
```

PostgreSQL is intentionally not published to the host: the backend is its only application consumer, and it reaches
port `5432` through the private Compose network. Use `docker compose exec postgres psql ...` for local administration;
this also avoids colliding with a native PostgreSQL server on macOS.

**Commands**

```bash
docker compose up -d --build            # build and start
docker compose ps
docker compose logs -f backend          # also: frontend, postgres
docker compose restart backend
docker compose exec postgres psql -U payflow -d payflow
```

Compose reads root `.env` for interpolation and `backend/.env` only into the backend. Recreate containers after changing variables with `docker compose up -d --build`.

## Free cloud hosting ($0/month)

```mermaid
flowchart LR
  B[Browser] -->|HTTPS, session cookie| V["Vercel Hobby: Next.js dashboard + server proxy"]
  V -->|HTTPS + X-Api-Key, server-side only| R["Render Free web service: Spring Boot (Docker)"]
  R -->|TLS, direct endpoint| N[("Neon Free PostgreSQL")]
  R -->|HTTPS, sandbox only| VS["Visa Acceptance sandbox"]
  GH[GitHub master] -->|deploy.yml: tests, image boot check, deploy hook, smoke tests| R
```

The browser only talks to Vercel; the Vercel server attaches the API key, so the backend needs no CORS and no browser-visible secret. Docker Compose is unchanged and remains the local development stack.

**Why not Vercel Container Runtime for the backend?** It was evaluated and is not compatible with this backend. Vercel containers are stateless, request-scoped and scale to zero after 5 minutes (limits as documented by Vercel at the time of writing; verify before relying on them). PayFlow needs, in the same process: the 15-second SSE heartbeat and in-memory event stream (`EventStream`), the scheduled Visa reconciler (`PendingReconciler`), and long-lived Flyway/JDBC startup on a JVM. Those are background work that Vercel's container model does not run between requests, and an in-memory event stream breaks across multiple instances. Image storage in Vercel Container Registry is also metered. Render Free runs the existing Dockerfile as an ordinary long-lived process, so it was chosen. Vercel Hobby keeps the dashboard.

**What "free" means here.** Render Free web services sleep after 15 minutes without inbound traffic and take roughly a minute to wake (JVM start); they have 512 MB RAM and a monthly instance-hour allowance. Neon Free has about 0.5 GB storage, suspends after about 5 minutes idle and has a monthly compute-hour allowance. Both providers can change terms; check their pricing pages and never add a payment method or upgrade. If an allowance runs out the service pauses rather than bills, and the dashboard shows the offline banner. This setup is suitable for a demo or sandbox, not live payments.

**Cold starts and retries, by layer**
- *Database:* the backend retries Flyway's first connection for about 50 seconds (`DB_CONNECT_RETRIES`, `DB_CONNECT_RETRY_INTERVAL`), waits up to 30 seconds for a suspended Neon database to resume, and recycles pooled connections after 4 minutes, before Neon drops them. Verified locally: the API started before its database existed and came up once it appeared, and after a database restart requests returned 500 and then 200 again with no API restart.
- *Reconciler:* polls every 10 minutes on the free setup so an idle database can suspend. Pending Visa operations are therefore confirmed with some delay, and only while the API is awake.
- *Dashboard:* shows "Payment API offline" with an explanation, keeps the last confirmed figures labelled as possibly stale, retries with backoff, polls every 15 seconds while the live stream is down and recovers on its own. It never shows invented data.
- *CI:* every post-deploy check waits and retries for several minutes.
- Do **not** add an uptime pinger to keep the services awake: it burns the free allowances and defeats the sleep design.

### One-time manual setup

1. **Neon** (neon.com, Free plan, no card): create a project and database. In *Connect*, turn **off** "Connection pooling" and copy the **direct** host (no `-pooler` in the name; Flyway needs a direct connection). Build `DB_URL=jdbc:postgresql://<host>/<database>?sslmode=require`, plus `DB_USER` and `DB_PASSWORD`.
2. **Render** (render.com, Free instance type, no card): *New > Blueprint*, select this repository; [`render.yaml`](render.yaml) declares only a `free` plan. Enter the `sync: false` secrets: `DB_URL`, `DB_USER`, `DB_PASSWORD`, `PAYFLOW_DEMO_API_KEY` (`openssl rand -base64 36`), `PAYFLOW_VISA_MERCHANT_ID`, `PAYFLOW_VISA_KEY_ID`, `PAYFLOW_VISA_SHARED_SECRET` (sandbox values from the Visa Developer portal). Confirm the summary shows no paid items before approving. Copy the service URL and the *Settings > Deploy Hook* URL.
3. **Vercel** (Hobby, existing project, Production environment): `PAYFLOW_API_ORIGIN` = the Render URL, `PAYFLOW_DEMO_API_KEY` = the same key as Render, `PAYFLOW_API_TIMEOUT_MS=25000` (gives a waking API time to answer), `PAYFLOW_DASHBOARD_USER`, `PAYFLOW_DASHBOARD_PASSWORD` (14+ characters), `PAYFLOW_SESSION_SECRET` (32+ characters). Never prefix these with `NEXT_PUBLIC_`. Ensure production builds the dashboard branch containing the hardened proxy (`fix/production-api` in the frontend repository, or `master` once merged).
4. **GitHub** (*Settings > Secrets and variables > Actions*): secrets `RENDER_DEPLOY_HOOK_URL` and `PAYFLOW_SMOKE_API_KEY` (same value as `PAYFLOW_DEMO_API_KEY`); variables `PAYFLOW_API_URL` (Render URL) and `PAYFLOW_WEB_URL` (the Vercel URL); an environment named `production`.

```bash
# Names only. Real values live in Render, Vercel and GitHub, never in Git.
# Render:  DB_URL DB_USER DB_PASSWORD PAYFLOW_DEMO_API_KEY PAYFLOW_VISA_MERCHANT_ID PAYFLOW_VISA_KEY_ID PAYFLOW_VISA_SHARED_SECRET
# Vercel:  PAYFLOW_API_ORIGIN PAYFLOW_DEMO_API_KEY PAYFLOW_API_TIMEOUT_MS PAYFLOW_DASHBOARD_USER PAYFLOW_DASHBOARD_PASSWORD PAYFLOW_SESSION_SECRET
# GitHub:  secrets RENDER_DEPLOY_HOOK_URL PAYFLOW_SMOKE_API_KEY; variables PAYFLOW_API_URL PAYFLOW_WEB_URL
```

Payments stay sandbox-only: the Visa gateway is compiled against `https://apitest.visaacceptance.com`, and the backend refuses weak API keys (`PAYFLOW_REQUIRE_STRONG_KEYS=true`).

### Automated deployment

[`deploy.yml`](.github/workflows/deploy.yml) runs on every push to `master`: backend and frontend tests (reusing `checks.yml`), a Docker build that boots the image against PostgreSQL and waits for `/actuator/health`, a call to the Render deploy hook, a wait for `UP`, then smoke tests (unauthenticated request gets 401; authenticated payments and summary reads return 200; the public dashboard's `/api/health` reports `"api":"up"`). Render builds the image on its own free build capacity and keeps the old instance until the new one passes its health check. Vercel redeploys the dashboard from its Git integration. Until the secrets above exist the workflow stops at its first step and changes nothing.

### Cloud troubleshooting and rollback

| Symptom | Check | Fix |
|---|---|---|
| "Payment API offline", first load after idle | Wait about a minute | Normal wake-up; the dashboard retries by itself. |
| Still offline after 3 minutes | Render service logs; `curl <render-url>/actuator/health` | Wrong `DB_URL`, a `-pooler` host, or an exhausted free allowance (Render or Neon dashboards). |
| Dashboard `/api/health` says `misconfigured` | Vercel variables | A required variable is missing or invalid. |
| 502 "rejected the service credentials" | Keys differ | Make Vercel and Render `PAYFLOW_DEMO_API_KEY` identical; redeploy both. |
| Startup fails on migrations | Render logs | Use the direct Neon host; check `DB_USER`/`DB_PASSWORD`. |

**Rollback.** Backend: Render > payflow-api > Events > earlier successful deploy > *Rollback* (migrations are forward-only; avoid rolling back across one). Dashboard: Vercel > Deployments > earlier production deployment > *Promote*. Code: `git revert` on `master`; the pipeline redeploys. Data lives in Neon, so redeploys never lose it; Neon's restore window on the free plan is short.

### Local only: Troubleshooting "Payment API unavailable — check Docker services"

This message comes from the dashboard proxy (`frontend/lib/server/upstream.ts`) when it cannot reach the backend. In public mode the text is shortened to "Payment API unavailable. Please try again shortly."

```bash
docker compose ps                                   # is backend "Up"? did it restart?
docker compose logs --tail=100 backend              # Flyway or datasource errors, port clashes
curl -i http://localhost:8081/actuator/health       # expect HTTP 200 and {"status":"UP"}
curl -s http://localhost:3000/api/health            # shows web up, api up or down
docker compose exec frontend printenv PAYFLOW_API_ORIGIN   # http://backend:8081 in Compose
```

If Docker Desktop is stopped on macOS, start it with `open -a Docker`, wait for Docker Desktop to report that the engine is running, then retry `docker info`. If the dashboard runs directly on the host (`npm run dev`), use `http://localhost:8081`; in Compose it must use `http://backend:8081`. A 502 "Payment API rejected the service credentials" means the two `PAYFLOW_DEMO_API_KEY` values differ.

## GitHub Actions pipeline

GitHub Actions is the pipeline that runs on every pull request and on `master`. Jenkins (next section) remains as a separate, self-hosted option. Nothing here deploys except `deploy.yml`, which is unchanged.

| Workflow | Runs on | What it proves | Secrets used |
|---|---|---|---|
| [`checks.yml`](.github/workflows/checks.yml) | PRs, non-`master` pushes, and reused by `deploy.yml` | `mvn test` (backend); `tsc`, ESLint, Vitest and `next build` (frontend). **Unchanged.** | none |
| [`deploy.yml`](.github/workflows/deploy.yml) | push to `master` | checks, Docker build and boot, Render deploy hook, live health and smoke tests. **Unchanged.** | Render hook, smoke key |
| [`quality.yml`](.github/workflows/quality.yml) | PRs, `master` | JUnit reports, JaCoCo and Vitest coverage with minimum gates, proof that suites really ran (no skipped tests), frontend submodule pin check | none |
| [`e2e.yml`](.github/workflows/e2e.yml) | PRs, `master` | isolated payment lifecycle on a throwaway database (below) | none |
| [`security.yml`](.github/workflows/security.yml) | PRs, `master`, weekly | CodeQL, gitleaks, Trivy dependency and image scans, dependency review | none |
| [`production-health.yml`](.github/workflows/production-health.yml) | every 6 hours, manual | read-only checks of the live deployment | optional smoke key (GET only) |
| [`publish-images.yml`](.github/workflows/publish-images.yml) | tag `vX.Y.Z`, manual on `master`, PRs (build and scan only) | scanned, versioned images on GHCR | `GITHUB_TOKEN` only |

### Deployment architecture

```mermaid
flowchart LR
  user([Browser]) -->|HTTPS| vercel["Vercel<br/>Next.js dashboard<br/>(server-side proxy)"]
  vercel -->|"HTTPS + X-Api-Key<br/>(server-side only)"| render["Render free web service<br/>Spring Boot API (Docker)"]
  render -->|"JDBC over TLS"| neon[("Neon PostgreSQL<br/>free tier")]
  render -.->|"only if enabled; sandbox host"| visa["Visa Acceptance<br/>test environment"]
  gh["GitHub Actions<br/>deploy.yml (master)"] -->|deploy hook| render
  gh -->|"GET-only checks<br/>production-health.yml"| vercel
  gh -->|"push tag / manual"| ghcr[("GHCR<br/>payflow-backend<br/>payflow-frontend")]
```

The hosting architecture is unchanged by this pipeline. The dashboard is deployed by Vercel's Git integration (a Vercel check appears on pull requests); the API is deployed by `deploy.yml`; the database is Neon. Images published to GHCR are **not** deployed anywhere: Render still builds `backend/Dockerfile` itself.

### Payment lifecycle E2E (`e2e.yml`)

`infrastructure/ci/e2e-backend.sh` starts a private Docker network, a PostgreSQL container on tmpfs and the backend image built from the commit, with freshly generated random API keys (masked, never printed). Visa is disabled and no provider credentials exist in the job, so the **simulator is the only provider** and no external payment call is possible. `infrastructure/ci/e2e_payment_flow.py` (standard library only) then runs:

| Area | Test |
|---|---|
| Authorisation | create, decline path, input validation, authentication enforced |
| Capture and refunds | capture once (a second capture is refused), partial then full refund, over-refund refused, declined payments cannot be captured or refunded |
| Idempotency | same key returns the same payment; same key with a different body conflicts; 8 parallel duplicates create exactly one payment; 6 parallel captures succeed exactly once |
| Merchant isolation | two merchants cannot read, capture, refund, list or edit each other's payments or profile; idempotency keys are scoped per merchant |
| Ledger | dashboard volumes move by exactly the captured and refunded amounts; reconciliation reports 0 unbalanced journals and no discrepancies, for each merchant |
| Public demo account | the read-only demo key can read, but create, capture, refund, reconcile, edit and delete are all rejected with HTTP 403 and the demo data is unchanged |
| Events and provider mapping | live events follow payment changes; `VISA_SANDBOX` is reported as "not configured" (503) because Visa is disabled |

The Next.js proxy check in the same script (`dashboard_frontend_serves_and_proxies_the_same_data`) needs the frontend container and is **skipped** in this backend-only job; the proxy is covered by the Vitest suites (`server-routes`, `server-config`, `demo-account`). The skip is counted and shown, never hidden. Run it yourself with `infrastructure/ci/e2e-backend.sh` (needs Docker).

The production health workflow deliberately does **not** repeat the read-only-demo mutation test against the live site: proving that a guard blocks writes means attempting a write, which belongs in the disposable stack.

### Verified results

Recorded from GitHub Actions runs of pull request [#7](https://github.com/domwokorach/PayFlow-Acceptance-Solution/pull/7) at commit `fc1845b` (2026-12-21). Re-read the linked runs rather than trusting this table if it is old.

| Check | Result | Evidence |
|---|---|---|
| Backend tests (JUnit) | **109 tests in 14 suites, 0 failed, 0 skipped** | [Quality reports run](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50854959684) |
| Backend line coverage (JaCoCo) | **89.8 %** of 758 lines (gate: 80 %) | same run, artifact `backend-junit-and-jacoco` |
| Frontend tests (Vitest) | **171 tests in 13 files, 0 failed, 0 skipped** | same run, artifact `frontend-junit-and-coverage` |
| Frontend line coverage (V8) | **54.6 %** (gate: 50 %) | same run |
| Payment lifecycle E2E | **14 passed, 0 failed, 1 skipped** (proxy test, see above) | [E2E run](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50854959137), artifact `e2e-junit-and-backend-log` |
| CodeQL (Java, JavaScript/TypeScript) | analyses completed; **1 open alert**: `java/spring-disabled-csrf-protection` (severity error) at `SecurityConfig.java:43`; none for JavaScript/TypeScript. See "What the security gates found" | [Security run](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50854959439), Security tab |
| gitleaks (full history) | no findings, after two documented allowlist entries (below) | same run |
| Trivy dependencies (Maven, npm) | no fixable HIGH/CRITICAL | same run |
| Trivy images (backend, frontend) | no fixable HIGH/CRITICAL, after rebuilding on patched bases | same run |
| Image build and scan | both images built and scanned; nothing pushed from a PR | [Publish run](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50854959667) |
| Existing `checks.yml` | passed | [run](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50854959230) |

"No findings" describes what those tools reported on that commit. They are not a security assessment or certification. The coverage figures are line coverage only.

What the security gates found on their first run, and what was done:

- **Container images:** the backend image had 19 and the frontend image 3 fixable HIGH vulnerabilities in the base image's OS packages, and the frontend image bundled npm's own `node-tar` (22 HIGH). Fixed by running `apk upgrade` in both runtime stages and removing npm, corepack and yarn from the frontend runtime image (the server only runs `node server.js`). Nothing was waived.
- **gitleaks:** 41 findings in history, all false positives of two kinds: the documented localhost placeholder `local-only-change-me` in curl examples, and Spring Security's random, unused default-user password printed in surefire reports that an earlier commit tracked by mistake. They are covered by two narrow rules in [`.gitleaks.toml`](.gitleaks.toml); any other finding still fails the job. `backend/target/` is no longer tracked and is git-ignored.
- **Dependency review:** needed the repository's dependency graph, which is now enabled.
- **CodeQL:** one open alert, `java/spring-disabled-csrf-protection` in `SecurityConfig.java`. CSRF protection is disabled on purpose: the API is stateless, authenticates with a header API key and sets no cookies, so there is no ambient credential for a cross-site request to ride on (the dashboard's own same-origin check covers its cookie session). That is a design argument, not a fix, and it is **not** dismissed: the alert stays open in the Security tab for the repository owner to triage. (An earlier revision of this README wrongly said CodeQL reported 0 alerts; that check was made before the first analysis had landed on the default branch.)

### Artifacts and reports

Each run uploads artifacts for 30 days: `backend-junit-and-jacoco` (Surefire XML, JaCoCo HTML/CSV/XML), `frontend-junit-and-coverage` (JUnit, lcov, Cobertura, HTML), `e2e-junit-and-backend-log`. JUnit results also appear as pull-request checks (`Backend JUnit report`, `Frontend JUnit report`, `E2E JUnit report`). Security findings from Trivy and gitleaks are uploaded as SARIF to the repository's **Security → Code scanning** tab alongside CodeQL.

### Production health (`production-health.yml`)

Every 6 hours (and on demand), using GET requests only: API `/actuator/health` is UP (waits through a free-tier cold start); an unauthenticated API read returns 401; the dashboard login page responds; the dashboard reports the API as up; the dashboard proxy refuses data without a session; HSTS is present; and, when `PAYFLOW_SMOKE_API_KEY` exists, an authenticated read of the dashboard summary and a reconciliation read with no unbalanced journals. It never signs in, creates, captures or refunds a payment. A failure means the live site is down or misconfigured; it does not test a pull request.

### Container publishing (`publish-images.yml`)

Images are `ghcr.io/domwokorach/payflow-backend` and `ghcr.io/domwokorach/payflow-frontend`. Pushing a tag such as `v0.2.0` publishes `0.2.0`, `0.2`, `sha-<commit>` and `latest`. A manual run on `master` publishes `sha-<commit>` and `edge` only. Pull requests build and scan but never log in or push. Every image is scanned with Trivy before it is pushed (fixable HIGH/CRITICAL block publishing) and carries SBOM and provenance attestations from BuildKit. New GHCR packages are private until you change their visibility in the package settings.

### Security automation summary

| Control | Tool | Gate |
|---|---|---|
| Static analysis | CodeQL `security-extended`, Java and JavaScript/TypeScript | analysis must complete; alerts are triaged in the Security tab (1 open, see above) |
| Secret scanning | gitleaks (checksum-verified binary) over full history; GitHub secret scanning and push protection (enabled on the repository) | any finding fails |
| Dependency scanning | Trivy on `pom.xml` and lockfiles; GitHub dependency review on PRs; Dependabot alerts | fixable HIGH/CRITICAL fails |
| Container scanning | Trivy on both images | fixable HIGH/CRITICAL fails |
| Supply chain | Dependabot version updates for Maven, npm, Docker, Compose and GitHub Actions ([`.github/dependabot.yml`](.github/dependabot.yml)); Trivy and gitleaks installed from pinned, checksum-verified releases | PRs only; nothing auto-merges |

Known gaps: actions are pinned to major versions, not commit SHAs (Dependabot proposes updates); the Maven scan reads `pom.xml` and the built jar, not a full SBOM; there is no DAST, no load test and no browser end-to-end test; the production check cannot see inside Render or Neon.

### Frontend submodule

`frontend/` is a Git submodule of this same repository (`.gitmodules`), pinned by commit. `quality.yml` fails if the pin is missing, the checkout differs from it, or the pinned commit is not published on the remote. Update the pin deliberately (`git -C frontend fetch && git -C frontend checkout <commit>`, then commit `frontend`). Dependabot cannot update a submodule's lockfile from this repository, so only the root `package.json` is covered. Merge pull requests with merge commits so pinned commits stay reachable from `master`.

### Branch protection

`master` is **not** protected today. [`docs/branch-protection.md`](docs/branch-protection.md) lists the required checks and rules, and `infrastructure/ci/apply-branch-protection.sh` applies them on request (dry run by default).

### Visa sandbox testing

No GitHub Actions workflow calls the Visa sandbox, and the E2E job runs with Visa disabled and no credentials. Any future sandbox test must be `workflow_dispatch`-only, in its own approval-gated environment, and named as such (see the branch protection guide). **No external Visa processing is claimed or evidenced by this pipeline.**

## Jenkins CI/CD Pipeline

<p align="center">
  <picture>
    <source srcset="docs/images/jenkins-ci-cd-pipeline.webp" type="image/webp">
    <img src="docs/images/jenkins-ci-cd-pipeline.png" alt="Jenkins Stages view: PayFlow-CI-CD build #1 succeeded in 7.8 seconds across Initialisation, Pipeline Validation, CI/CD Readiness, Complete and Post Actions" width="100%">
  </picture>
</p>
<p align="center"><em>Figure 1. Jenkins Stages view for pipeline <code>PayFlow-CI-CD</code>, build #1: successful, 7.8 seconds.</em></p>

**What the screenshot shows (verified from the image):** pipeline `PayFlow-CI-CD`, build **#1**, status **successful**, **7.8 s**, started by the repository owner. Stages: Initialisation (0.26 s), Pipeline Validation (0.14 s), CI/CD Readiness (0.6 s), Complete (0.22 s), Post Actions (0.47 s). The log line reads "SUCCESS: PayFlow pipeline completed".

**What it does not show.** These five stages are a lightweight validation job. They are **not** the stages of the repository's `Jenkinsfile`, and the job definition behind the screenshot is not in the repository. The run does not demonstrate automated tests, security scans, Docker builds or deployments, and none is claimed.

### The repository `Jenkinsfile`

Declarative pipeline on agent label `payflow-agent` (JDK 21, Maven, Node 24, Docker CLI/Compose, gitleaks, Trivy). It validates both Compose files and runs unit, integration and isolated-stack end-to-end tests. **It does not deploy anything.** Setup details: [`JENKINS.md`](JENKINS.md).

| # | Stage | What it does |
|---|---|---|
| 1 | Checkout | Clean workspace, `checkout scm`, verify `backend/pom.xml`, `frontend/package.json`, `frontend/package-lock.json` and `infrastructure/ci/e2e.sh` exist. |
| 2 | Tooling and Docker preflight | Requires Java 21 and Node 24; validates Docker daemon and both Compose configurations. |
| 3 | Backend Build | `mvn validate dependency:resolve`, then `clean package -DskipTests`. |
| 4 | Backend Unit Tests | `mvn test -Dtest='!*IntegrationTest'`; JUnit publish; `verify_reports.py` requires ≥ 40 tests and named classes. |
| 5 | Backend Integration Tests | `*IntegrationTest` with Testcontainers PostgreSQL 17 (Visa gateway mocked); requires ≥ 30 tests. |
| 6 | Frontend Install | `npm ci`. |
| 7 | Frontend Quality Checks | `typecheck`, `lint:eslint`, `test:ci`; JUnit; requires ≥ 80 tests and named suites. |
| 8 | Frontend Production Build | `npm run build`. |
| 9 | End-to-End (isolated stack) | Parameter `RUN_E2E` (default true). `infrastructure/ci/e2e.sh` starts the disposable stack, checks backend and frontend health, runs `e2e_payment_flow.py`, then tears down only that test stack. Simulator only. |
| 10 | Security Checks | `repo-hygiene.sh`; gitleaks on history and on reports/logs; dependency scan (HIGH/CRITICAL fixable findings → UNSTABLE; scan failure → FAILURE). |
| 11 | Visa Sandbox Smoke (optional) | Parameter `RUN_SANDBOX_SMOKE` (default false). Two real sandbox calls using Jenkins credentials. |
| 12 | Coverage and Reports | JaCoCo report; `coverage_gate.py` with thresholds 40 % (backend) and 50 % (frontend), below which the build is UNSTABLE; archive jar and reports. |
| 13 | Build Result | Summary echo. |

**Result policy.** SUCCESS: every required stage passed and reports prove essential tests ran. UNSTABLE: passed but a gate was missed. FAILURE: a build, test, security or verification step failed, or required tests did not run. Post actions: archive reports always, `cleanWs` on cleanup.

GitHub Actions is documented in [GitHub Actions pipeline](#github-actions-pipeline); `checks.yml` runs backend tests and frontend quality checks on Java 21 and Node 24.

### Jenkins troubleshooting

| Symptom | Likely cause | Check and fix |
|---|---|---|
| Checkout fails: "Missing backend/pom.xml…" | The Git remote contains only the dashboard. | `git ls-files \| grep -c '^backend/'` must not be 0. See [Repository status](#repository-status-read-first). |
| Preflight fails on Node version, or `npm ci` fails with an engine error | The dashboard requires `^24.15.0` with `engine-strict`. | Align the agent image with Node 24 and `frontend/.nvmrc`. |
| "no space left on device" | Docker disk image full. | `docker builder prune`. |
| Tests "did not run" | `verify_reports.py` found fewer tests than the minimum. | Open the stage's JUnit report. |
| Cannot reach GitHub webhooks | Jenkins is localhost-only. | Use a tunnel, or rely on 15-minute polling. |

## Testing and quality assurance

### Frontend (executed 2026-11-27, in `frontend/`, Node 24.22.3)

| Check | Command | Result |
|---|---|---|
| Unit, component and route tests | `npm test` | **12 files, 148 tests passed, 0 failed, 0 skipped** (3.8 s) |
| Type check | `npm run typecheck` | Passed |
| ESLint | `npm run lint:eslint` | 0 errors, 7 warnings (unused variables in tests) |
| Coverage | `npm run test:coverage` | Lines 57.54 % (1376/2391), branches 86.72 %, functions 68.81 % |

| Test file | Tests | Covers |
|---|---|---|
| `server-routes.test.ts` | 23 | Proxy allowlist, same-origin check, upstream handling |
| `server-config.test.ts` | 12 | Fail-closed configuration, public versus local rules |
| `server-session-policy.test.ts` | 9 | Session signing and expiry, login throttling |
| `login-form.test.tsx` | 2 | Login form |
| `notification-utils.test.ts` / `notifications-ui.test.tsx` | 24 / 24 | Notification logic and UI |
| `payment-ui.test.tsx` | 11 | Create, capture and refund flows |
| `merchants.test.ts` | 12 | Merchant data helpers |
| `live.test.ts` | 8 | SSE reconnect, de-duplication, resume |
| `countup.test.ts` | 9 | Count-up animation maths |
| `contrast.test.ts` | 13 | Colour contrast (accessibility) |
| `hydration.test.tsx` | 1 | No hydration mismatch |

`npm run test:ci` additionally writes `reports/junit.xml` and Cobertura output. Other scripts: `test:watch`, `test:coverage`.

### Backend

The backend sources, Flyway migrations and JUnit tests are in `backend/`. Unit tests run with Maven; integration tests use Testcontainers and require Docker.

| Level | Classes |
|---|---|
| Unit | `PaymentPolicyTest`, `IdempotencyTest`, `MerchantServiceTest`, `RequestValidationTest`, `ApiKeyPolicyTest`, `VisaAcceptanceGatewayTest`, `VisaJwtSignerTest`, `VisaConfigTest` |
| Integration | `MerchantApiIntegrationTest`, `MerchantIsolationIntegrationTest`, `VisaPaymentWorkflowIntegrationTest`, `PaymentEventsIntegrationTest`, `SseStreamIntegrationTest` |

### End-to-end, regression and gaps

- **End-to-end:** `infrastructure/ci/e2e_payment_flow.py` covers create, idempotent retry, capture, partial and full refund, details, dashboard and ledger consistency, live events, provider error mapping, merchant update, authentication and concurrency.
- **No browser E2E** (Playwright/Cypress), **no automated accessibility audit**, and **no load tests** exist. There is no dedicated regression suite beyond the above.

## API documentation

Base path `/api/v1` on the backend (port 8081). Through the dashboard the same routes are available at `/api/*` (without `v1`) behind the session. Full request and response schemas, examples and error shapes are in [`docs/api-reference.md`](docs/api-reference.md).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/payments?q=&status=` | List payments |
| `POST` | `/api/v1/payments` | Create (authorise). Header `Idempotency-Key` required |
| `GET` | `/api/v1/payments/{id}` | Get one payment |
| `POST` | `/api/v1/payments/{id}/capture` | Capture. `Idempotency-Key` required |
| `POST` | `/api/v1/payments/{id}/refunds` | Refund. `Idempotency-Key` required |
| `POST` | `/api/v1/payments/{id}/reconcile` | Read-only status check for a pending Visa sandbox operation |
| `GET` | `/api/v1/dashboard/summary?days=30` | Totals, daily series, status counts, provider health |
| `GET` | `/api/v1/reconciliation` | Awaiting items, ledger balance, discrepancies |
| `GET` | `/api/v1/merchants` | List merchants |
| `PATCH` | `/api/v1/merchants/{merchantId}` | Update display name, contact email, business name |
| `GET` | `/api/v1/events/stream` | Server-Sent Events; resume with `Last-Event-ID` or `?lastEventId=` |
| `GET` | `/actuator/health`, `/actuator/info` | Unauthenticated operational endpoints; health hides component details |

All `/api/v1/**` calls require an API key as `X-Api-Key` (also accepted: `X-Demo-Api-Key`, or `Authorization: Bearer`). `/actuator/prometheus` is not exposed by default. Dashboard-only routes: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`, `GET /api/health`.

```bash
curl -s -X POST http://localhost:8081/api/v1/payments \
  -H 'Content-Type: application/json' \
  -H 'X-Api-Key: local-only-change-me' \
  -H 'Idempotency-Key: demo_create_0001' \
  -d '{"amountMinor":12500,"currency":"GBP","simulateDecline":false}'
```

`local-only-change-me` is a documented local placeholder. Never use it off localhost.

External integration: Visa Acceptance sandbox, operations authorise (`POST /pts/v2/payments`), capture (`/pts/v2/payments/{id}/captures`) and refund (`/pts/v2/captures/{id}/refunds`). Official docs: <https://developer.visaacceptance.com/>.

## Payment processing and transaction lifecycle

```mermaid
sequenceDiagram
  autonumber
  actor Op as Operator
  participant UI as Dashboard
  participant PX as Next.js proxy
  participant API as PayFlow API
  participant DB as PostgreSQL
  participant V as Visa sandbox
  Op->>UI: New payment
  UI->>PX: POST /api/payments + Idempotency-Key
  PX->>API: POST /api/v1/payments + X-Api-Key
  API->>DB: Lock idempotency key, check fingerprint
  alt provider SIMULATED
    API->>DB: Insert payment AUTHORIZED or DECLINED, event
  else provider VISA_SANDBOX
    API->>DB: Persist intent (IN_FLIGHT), PENDING_AUTHORIZATION
    API->>V: Authorise (outside the DB transaction)
    V-->>API: outcome
    API->>DB: Commit AUTHORIZED, DECLINED or REVIEW_REQUIRED
  end
  API-->>UI: 201 PaymentView
  Op->>UI: Capture
  UI->>API: POST /payments/{id}/capture
  API->>DB: One transaction: status CAPTURED + balanced ledger journal + event
  API-->>UI: PaymentView
  API--)UI: SSE PAYMENT_STATUS_CHANGED
```

```mermaid
stateDiagram-v2
  [*] --> AUTHORIZED
  [*] --> DECLINED
  [*] --> PENDING_AUTHORIZATION : Visa sandbox
  PENDING_AUTHORIZATION --> AUTHORIZED
  PENDING_AUTHORIZATION --> DECLINED
  PENDING_AUTHORIZATION --> REVIEW_REQUIRED
  AUTHORIZED --> CAPTURED
  AUTHORIZED --> CAPTURE_PENDING : Visa sandbox
  CAPTURE_PENDING --> CAPTURED : confirmed
  CAPTURED --> PARTIALLY_REFUNDED
  CAPTURED --> REFUNDED
  CAPTURED --> REFUND_PENDING : Visa sandbox
  REFUND_PENDING --> PARTIALLY_REFUNDED
  REFUND_PENDING --> REFUNDED
  PARTIALLY_REFUNDED --> REFUNDED
  CAPTURE_PENDING --> REVIEW_REQUIRED : unknown outcome
  REFUND_PENDING --> REVIEW_REQUIRED : unknown outcome
```

| Stage | Behaviour (verified in source) |
|---|---|
| Validation | `amountMinor` positive and ≤ 100,000,000; `currency` three capitals (the demo accepts GBP only); `Idempotency-Key` 8–128 letters, digits, `-` or `_`; `provider` `SIMULATED` or `VISA_SANDBOX`. |
| Idempotency | Unique per merchant, row-locked; reusing a key with a different body gives `409`. A repeat returns the current payment projection, not a cached HTTP response. |
| Capture | Allowed only from `AUTHORIZED`; full amount only (no partial capture). |
| Refund | From `CAPTURED` or `PARTIALLY_REFUNDED`; over-refund gives `409`. |
| Ledger | One debit and one credit of equal amount per journal. Capture: debit `MERCHANT_CLEARING`, credit `MERCHANT_PAYABLE`; refund reverses. For Visa payments, entries post only on confirmed capture or refund. |
| Unknown provider outcome | Goes to `REVIEW_REQUIRED`; never blindly retried. A background reconciler (every 30 s) uses read-only lookups for operations awaiting the provider. |
| Settlement | **Not implemented.** |
| History | Payments list, audit log and domain events tables. |

**Simulation versus live.** `SIMULATED` is a local stand-in. `VISA_SANDBOX` sends a fixed published test card to Visa's **test** host; no card data is accepted from browsers or stored. Neither performs live financial processing. `simulateDecline: true` forces a simulated decline.

## UI/UX and design

**Branding.** Logo: [`docs/logo-readme.png`](docs/logo-readme.png) (README) and `public/logo.png` (app). Typeface: Inter Variable.

**Palette** (`frontend/lib/theme.ts`, light mode): text `#1F2937`, panel `#FFFFFF`, accent `#3B82F6` (filled buttons use darker `#1D4ED8` for 6.7:1 contrast), success `#10B981`, error `#EF4444`, warning `#F59E0B`. Dark mode: primary `#60A5FA`, text `#E5E7EB`, success `#34D399`, error `#F87171`, warning `#FBBF24`.

**Layout and behaviour.** App shell with collapsible navigation (Workspace: Dashboard, Payments, Merchants, Connectors; Insights: Analytics, Reconciliation; Build: Developers, Settings), a header with search, live indicator, sandbox badge, refresh, new payment, theme toggle, notifications and profile. A "Sandbox environment" notice sits in the sidebar. Notifications appear as toasts and in a notification centre.

**Figma.** No Figma file, link or export exists in the repository, so no Figma reference is made. The design is implemented directly in the MUI theme.

<p align="center">
  <img src="docs/images/payments.png" alt="Payments page with transactions table, status filters and sandbox notice" width="100%"><br>
  <em>Payments</em>
</p>
<p align="center">
  <img src="docs/images/merchants.png" alt="Merchants page" width="100%"><br>
  <em>Merchants</em>
</p>
<p align="center">
  <img src="docs/images/developers.png" alt="Developers page with REST endpoint reference" width="100%"><br>
  <em>Developers</em>
</p>

Three further unnamed screenshots (`docs/Screenshot 2026-11-16 at …png`) are kept as they are.

## Security and compliance

**Implemented controls** (verified in source)

| Area | Control | Where |
|---|---|---|
| Dashboard authentication | Single operator sign-in, constant-time comparison, generic error message. | `frontend/app/api/auth/login/route.ts` |
| Sessions | HMAC-SHA-256 signed token, 8 h, `HttpOnly`, `SameSite=Lax`, `Secure` and `__Host-` in public mode. | `frontend/lib/server/session.ts` |
| Page and API gating | Pages redirect to `/login`; API routes require a session; misconfiguration fails closed with 503. | `frontend/proxy.ts`, `lib/server/auth.ts` |
| Proxy allowlist | Only the eight documented routes; others get 404 or 405. | `frontend/lib/server/policy.ts` |
| CSRF | Mutations need same-origin (`Sec-Fetch-Site` / `Origin`). | `policy.ts` |
| Input limits | Body 16 KiB, query 512 characters, idempotency key ≤ 128 characters. | `policy.ts`, proxy route |
| Credential handling | API key and secrets server-side only; upstream headers rebuilt from scratch; no `NEXT_PUBLIC_` secrets. | `lib/server/upstream.ts` |
| Merchant isolation | Server-held key binds every request to one merchant; HTTP-level isolation tests including SSE. | `backend/.../security/`, `MerchantIsolationIntegrationTest` |
| API keys | SHA-256 digests only; revocable; minimum length 16 (32 with strong-keys mode). | `ApiKeyService`, `ApiKeyBootstrap` |
| Backend input validation | Bean Validation; structured field errors. | `model/*Dtos.java`, `ApiExceptionHandler` |
| Backend session policy | Stateless, CSRF off (no cookies exist), unmatched routes denied. | `SecurityConfig.java` |
| Rate limiting | Login only: 5 failures per 15 min per address, **per server instance**. | `lib/server/login-limit.ts` |
| Logging | Fixed non-sensitive fields only; no bodies, headers, keys or error messages. | `lib/server/log.ts` |
| Sensitive data | Amounts and IDs only; no card data accepted or stored. | `PaymentDtos.java` |
| Secret scanning | gitleaks on history (GitHub Actions: fails on any finding; Jenkins: also reports); `.env` hygiene check; GitHub secret scanning with push protection. | `.github/workflows/security.yml`, `.gitleaks.toml`, `infrastructure/ci/` |
| Dependency scanning | Trivy on Maven and npm lockfiles, GitHub dependency review and Dependabot alerts; Jenkins scan is UNSTABLE on fixable HIGH/CRITICAL. | `security.yml`, `.github/dependabot.yml`, `infrastructure/ci/dependency-scan.sh` |
| Static analysis | CodeQL (Java, JavaScript/TypeScript) with `security-extended` queries. | `security.yml` |
| Container scanning | Trivy on the backend and frontend images; fixable HIGH/CRITICAL fail the build and block publishing. | `security.yml`, `publish-images.yml` |
| Read-only demo account | The public demo key is read-only at the API: write requests get 403, verified in an isolated stack on every pull request. | `e2e.yml`, `ApiKeyBootstrap.java`, `SecurityConfig.java` |

**Not implemented or not verified**

- **CORS:** no configuration exists; the browser only calls the same-origin proxy.
- **Security headers** (CSP, X-Frame-Options): none set in `next.config.ts` or `proxy.ts`. The live Vercel deployment does send `Strict-Transport-Security` (checked every 6 hours by `production-health.yml`); that header comes from the hosting platform, not this code.
- **Backend rate limiting:** none. Add a platform rate-limit rule on `/api/auth/login` as `frontend/docs/deployment.md` advises.
- **Roles, OAuth2/OIDC, per-user audit identity, KMS-managed secrets:** not implemented.
- **Actuator:** `/actuator/prometheus` is unauthenticated by design; do not expose the backend publicly.
- **Certification:** PayFlow claims **no** PCI DSS, GDPR, SOC 2, ISO 27001 or Visa certification.

**Reporting a vulnerability.** Privately; see [SECURITY.md](SECURITY.md).

**Compliance position.** PayFlow is a sandbox portfolio project. It is **not** PCI DSS certified or assessed, is not production-ready for real payments, and no successful external Visa processing is evidenced by the automated pipeline (the E2E job runs with Visa disabled). Automated scans reduce risk; they do not replace a security assessment.

## Troubleshooting

| Issue | Likely cause | Diagnose | Resolve |
|---|---|---|---|
| "Payment API unavailable" | Backend down or wrong origin | `curl localhost:3000/api/health`; `docker compose logs backend` | Start backend; fix `PAYFLOW_API_ORIGIN` (see [above](#troubleshooting-payment-api-unavailable--check-docker-services)) |
| Docker services not running | Build or start failure | `docker compose ps`; `docker compose logs` | `docker compose up -d --build`; free disk with `docker builder prune` |
| Frontend 503 "Service is not configured" | Public mode with missing or weak variables | Server log `config_invalid` lists variable names | Set the required variables ([table](#dashboard-frontend)) |
| Frontend 502 "rejected the service credentials" | Dashboard key differs from backend key | Compare the two `PAYFLOW_DEMO_API_KEY` values | Make them equal; recreate containers |
| 504 "Payment API timed out" | Backend slow | Backend logs | Raise `PAYFLOW_API_TIMEOUT_MS` (max 25000) |
| Sign-in fails or redirects in a loop | Wrong credentials, or secret changed | Network tab for `/api/auth/login` status | Check password and secret; clear cookies |
| 429 on login | Throttle (5 failures) | Response `Retry-After: 900` | Wait 15 min |
| Missing environment variables | `.env` not created or not reloaded | `docker compose config --quiet` (avoid printing resolved config) | Create `.env`; `docker compose up -d --build` |
| Port conflict (3000, 8081, 5432) | Another process | `lsof -nP -iTCP:8081 -sTCP:LISTEN` | Stop it or set `POSTGRES_HOST_PORT` for a database-only conflict |
| Database connectivity | Postgres unhealthy; wrong `DB_*` | `docker compose exec postgres pg_isready -U payflow` | Wait for healthy; check credentials |
| `npm ci` engine error | Wrong Node | `node -v` | `nvm use` (Node 24) |
| Backend 401 on API calls | Missing or revoked key | `curl -i … -H 'X-Api-Key: …'` | Use the configured key |
| Visa returns "503 Visa sandbox not configured" | Placeholder or empty credentials | Backend logs | Set all three `PAYFLOW_VISA_*` values and enable |
| Payment stuck in `*_PENDING` or `REVIEW_REQUIRED` | Provider outcome unknown | Reconciliation page; `POST …/reconcile` | Reconcile; manual review |
| Failed tests | Environment or code | `npm test`; for backend, Docker must run | Read the failing assertion; rerun |
| Jenkins failures | See [Jenkins troubleshooting](#jenkins-troubleshooting) | | |
| Notifications missing | Held in tab memory only | Reload clears them | Expected behaviour |

## Development and contribution

- **Workflow.** Work on a feature or fix branch and open a pull request into `master`. The dashboard repository currently uses `fix/production-api`. No formal branching strategy is documented in the repository.
- **Conventions.** TypeScript strict checking and ESLint (`npm run lint`); Material UI theme tokens, not hard-coded colours; server-only code lives in `frontend/lib/server/`. Commit messages in the history use a short imperative summary, sometimes with a `docs:` prefix.
- **Before a pull request.**

```bash
cd frontend
npm run typecheck && npm run lint:eslint && npm run test:ci && npm run build
```

- **Documentation.** British English; verify commands before documenting them; do not claim certifications.
- **Reference files.** [SECURITY.md](SECURITY.md), [LICENSE.md](LICENSE.md), [COPYRIGHT](COPYRIGHT). There is **no `CONTRIBUTING.md`** in the repository. The proprietary licence grants no right to reuse the code without written permission, so external contributions need the owner's agreement first.

## Roadmap and project status

**Completed** (verified): Docker Compose stack; PostgreSQL schema with Flyway V1–V5; simulated and Visa-sandbox authorise, capture and refund; database-serialised idempotency; balanced ledger; per-merchant hashed API keys and isolation tests; SSE live updates; transactional outbox; reconciliation report and pending-operation reconciler; OpenTelemetry, Prometheus and Grafana profile; dashboard with sign-in, hardened proxy and health endpoint; Jenkins pipeline definition, isolated agent and Docker-in-Docker daemon.

**In development / uncommitted:** the nested `frontend/` branch `fix/production-api` is one commit ahead of its remote branch.

**Planned** (from the snapshot's `docs/roadmap.md`; unchecked there): OAuth2/OIDC and RBAC; database-side ledger balancing; transactional outbox with Kafka consumers; provider timeouts, retries and circuit breakers; reconciliation batch jobs; performance benchmarks; threat model and ADRs; hardened AWS deployment.

### Known limitations

- The frontend remains a nested Git repository and the root also contains a legacy dashboard copy; Compose and Vercel use `frontend/`.
- The Jenkins agent image itself is managed outside this repository; it must meet the requirements in [`JENKINS.md`](JENKINS.md).
- **Duplicated dashboard:** an older copy sits at the repository root alongside `frontend/`.
- **Licence conflict:** project docs say proprietary while an older embedded Jenkins snapshot contains a separate MIT `LICENSE`; review before redistributing.
- The Jenkins screenshot is from a five-stage validation job, not the repository `Jenkinsfile`.
- Local Compose has optional single-operator sign-in when dashboard credentials are configured; hosted deployments require it. All three services have health checks.
- `SECURITY.md` still says the dashboard has no login.
- No security headers, no backend rate limiting, no browser E2E or accessibility audit.
- Single currency (GBP) in the demo; no partial capture; no settlement.

### Technical debt and production-readiness

Remove the duplicate dashboard; add security headers, OIDC and roles, backend rate limiting and a database-level ledger invariant; obtain an independent security review before any live use.

## Licence and copyright

Copyright © 2026 PayFlow. All rights reserved. Proprietary; see [LICENSE.md](LICENSE.md) and [COPYRIGHT](COPYRIGHT). The licence badge reflects this. PayFlow is not affiliated with Visa or any payment network.
