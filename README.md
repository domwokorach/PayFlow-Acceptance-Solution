<p align="center">
  <img src="docs/logo-readme.png" alt="PayFlow Acceptance Solution" width="320">
</p>

<h1 align="center">PayFlow Acceptance Solution</h1>

<p align="center">
  A sandbox payment-acceptance platform: authorise, capture and refund payments through an idempotent REST API with a double-entry ledger, reconciliation and a live operations dashboard.
</p>

<p align="center">
  <a href="https://pay-flow-acceptance-solution.vercel.app/"><strong>Live demo</strong></a> ·
  <a href="ARCHITECTURE.md">Architecture</a> ·
  <a href="API.md">API</a> ·
  <a href="TESTING.md">Testing</a> ·
  <a href="SECURITY.md">Security</a> ·
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution">Repository</a>
</p>

<p align="center">
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/quality.yml"><img alt="Quality reports" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/quality.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/e2e.yml"><img alt="Payment lifecycle E2E" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/e2e.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/security.yml"><img alt="Security" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/security.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/deploy.yml"><img alt="Deploy backend" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/deploy.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/production-health.yml"><img alt="Production health" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/production-health.yml/badge.svg?branch=master"></a>
  <a href="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/publish-images.yml"><img alt="Publish container images" src="https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/workflows/publish-images.yml/badge.svg?branch=master"></a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-4.1.2-6DB33F?logo=springboot&logoColor=white">
  <img alt="Java" src="https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-dashboard-000000?logo=vercel&logoColor=white">
  <img alt="Licence" src="https://img.shields.io/badge/licence-proprietary-lightgrey">
</p>

> **Sandbox only.** Payments are simulated, or sent to the Visa Acceptance **test** environment with test credentials. No real money moves. PayFlow is an independent portfolio project: it is not a Visa product, is not affiliated with or endorsed by Visa, and holds no PCI DSS, SOC 2 or ISO 27001 certification. Never enter real card data.

The workflow badges are live and read the latest `master` run of each workflow. The technology badges are static labels.

## Contents

[Overview](#overview) · [Live demonstration](#live-demonstration) · [Key features](#key-features) · [Technology stack](#technology-stack) · [System architecture](#system-architecture) · [CI/CD and DevSecOps](#cicd-and-devsecops) · [Quick start](#installation-and-quick-start) · [Documentation](#documentation) · [Limitations](#project-limitations) · [Author](#author)

## Overview

**What it does.** PayFlow lets an operator authorise, capture and refund card payments for a merchant, watch transactions arrive live, reconcile them against a ledger and inspect provider health, without touching real funds.

**The engineering problem.** Payment acceptance fails in awkward ways: clients retry, networks time out, providers answer "pending", and money records must stay balanced. PayFlow handles those cases deliberately:

- idempotent writes, so a retry never creates a second payment;
- every state change, ledger journal and event committed in one database transaction;
- a balanced double-entry ledger that reconciliation re-checks;
- read-only lookups for unknown provider outcomes, never a blind retry;
- per-merchant isolation enforced by the API, not by the browser.

**Why it exists.** It is a software-engineering portfolio project that demonstrates payment-systems design, full-stack delivery, cloud deployment, automated testing and DevSecOps in one repository.

**Intended users.** Engineers and reviewers evaluating payment-system design, and developers prototyping against a payments API in a sandbox.

**Value.** Technically, a working reference for idempotency, transactional consistency, a transactional outbox and server-side credential handling. For a reviewer, every claim below links to code, a test or a GitHub Actions run.

## Live demonstration

**Application:** <https://pay-flow-acceptance-solution.vercel.app/>

**Public read-only demo account**

1. Open the application. It redirects to the sign-in page.
2. In the **Demo account** panel, choose **Use Demo Credentials**, then **Sign in**. The credentials are shown on that page by design, so they are not repeated here.
3. Explore Overview, Payments, Merchants, Connectors, Analytics, Reconciliation and Developers.

The demo account uses a read-only API key bound to a merchant holding synthetic data only. The backend answers every create, capture, refund, reconcile, edit or delete request with HTTP 403, and the isolated E2E workflow proves that on every pull request.

The backend runs on a free Render instance and the database on a free Neon plan, so the **first request after a quiet period can take about a minute**. The dashboard shows an offline banner and retries on its own.

Screenshots below were captured from the live demo with the read-only account on 21 December 2026.

<p align="center">
  <img src="docs/images/demo-dashboard.png" alt="Overview dashboard with captured volume, refunds, success rate, status distribution and provider health" width="100%"><br>
  <em>Overview: KPIs, captured volume, status distribution and provider health.</em>
</p>
<p align="center">
  <img src="docs/images/demo-payments.png" alt="Payments table with status filters, date range and per-row capture and refund actions" width="100%"><br>
  <em>Payments: searchable, filterable transactions with capture and refund actions (the read-only account cannot perform writes).</em>
</p>
<p align="center">
  <img src="docs/images/demo-analytics.png" alt="Analytics page with payment volume, success versus decline, refund trend and status charts" width="100%"><br>
  <em>Analytics: volume, success versus decline, refund trend and status mix.</em>
</p>
<p align="center">
  <img src="docs/images/demo-reconciliation.png" alt="Reconciliation page showing 52 payments checked, no discrepancies and no unbalanced ledger journals" width="100%"><br>
  <em>Reconciliation: ledger balance and record checks calculated in PostgreSQL.</em>
</p>

Earlier screenshots of the [Merchants](docs/images/merchants.png) and [Developers](docs/images/developers.png) pages are also kept.

## Key features

| Capability | What is implemented | Source |
|---|---|---|
| Authorise, capture, refund | Authorise, full capture, partial and full refunds with enforced state transitions. Amounts are integer minor units (GBP in the demo). | `backend/.../core/PaymentService.java`, `PaymentPolicy.java` |
| Transaction management | Search, status and date filters, detail drawer, CSV export. | `frontend/app/payments/` |
| Double-entry ledger | One equal debit and credit per capture or refund, written in the same transaction as the status change. | `core/Ledger.java` |
| Reconciliation | Balance and discrepancy checks in SQL; read-only provider lookups for pending Visa sandbox operations; a background reconciler. | `core/ReconciliationService.java`, `visa/PendingReconciler.java` |
| Idempotency | Per-merchant keys, row-locked, request-fingerprinted. Same key and body replays; same key and different body returns 409. | `core/Idempotency.java` |
| Merchant isolation | The server-held API key binds each request to one merchant; HTTP-level isolation tests include the event stream. | `security/`, `MerchantIsolationIntegrationTest` |
| Visa Acceptance sandbox | Optional provider calling `apitest.visaacceptance.com` with a fixed test-card fixture. Not exercised by CI. See [limitations](#project-limitations). | `backend/.../visa/` |
| Real-time updates | Transactional outbox feeding Server-Sent Events, with resume and a resync fallback. | `events/`, `V3__domain_events_audit.sql` |
| Dashboard analytics | Volume, success versus decline, refund trend, status mix, hourly activity and provider health. | `frontend/app/analytics/` |
| Operator and demo access | A single operator sign-in and a public read-only demo sign-in, both through signed-cookie sessions. | `frontend/lib/server/`, `ApiKeyBootstrap.java` |

## Technology stack

| Area | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript 5.9, Material UI 9, Tailwind CSS 4, TanStack Query, Recharts, Motion |
| **Backend** | Java 21, Spring Boot 4.1 (Web MVC, JDBC, Validation, Security, Actuator), Maven |
| **Database** | PostgreSQL 17 (Neon in the cloud), Flyway migrations V1–V6 |
| **Payment integration** | Built-in simulator; Visa Acceptance sandbox (JWT, HS256 shared secret) |
| **DevOps** | Docker and Docker Compose, GitHub Actions, Jenkins pipeline definition, GHCR image publishing, Dependabot |
| **Testing** | JUnit 5, Mockito, Spring Boot Test, Testcontainers, JaCoCo; Vitest, Testing Library, jsdom, V8 coverage; Python end-to-end suite |
| **Observability** | Spring Actuator health, Micrometer with Prometheus registry, optional OpenTelemetry export, structured proxy logs, scheduled production health checks |
| **Cloud** | Vercel (dashboard), Render (API, Docker), Neon (PostgreSQL), GitHub Container Registry |

## System architecture

```mermaid
flowchart LR
  B([Browser]) -->|"HTTPS + session cookie"| V

  subgraph Vercel
    V["Next.js dashboard<br/>pages + server-side proxy"]
  end

  subgraph Render
    A["Spring Boot REST API<br/>API-key auth, ledger, idempotency,<br/>outbox + SSE, reconciler"]
  end

  N[("Neon PostgreSQL")]
  VS["Visa Acceptance<br/>sandbox"]

  V -->|"HTTPS + X-Api-Key<br/>added server-side only"| A
  A -->|"JDBC over TLS"| N
  A -.->|"optional, JWT-signed HTTPS"| VS
```

Key decisions (details and trade-offs in [ARCHITECTURE.md](ARCHITECTURE.md)):

- **The browser never holds an API key.** Same-origin `/api/*` routes check the session, apply a route allowlist, then add the key server-side. The backend needs no CORS.
- **Authentication is two layers.** The dashboard uses a signed, HttpOnly session cookie; the API uses per-merchant keys stored as SHA-256 digests. The Visa JWT is outbound provider authentication, not user authentication.
- **PostgreSQL is the source of truth for consistency.** Idempotency locks, status changes, ledger journals and outbox events share one transaction.
- **Provider calls happen outside the database transaction**, with unknown outcomes parked as `REVIEW_REQUIRED` and resolved by read-only lookups.
- **The API is a long-lived process** (not serverless) because of the in-memory event stream and the reconciler schedule.

## CI/CD and DevSecOps

Seven GitHub Actions workflows live in [`.github/workflows/`](.github/workflows/). Results below were read from the `master` runs for commit `e4424e3` on 21 December 2026.

| Concern | Workflow | Trigger | Latest `master` result |
|---|---|---|---|
| Continuous integration (`mvn test`; `tsc`, ESLint, Vitest, `next build`) | [`checks.yml`](.github/workflows/checks.yml) | pull requests, non-`master` pushes; reused by `deploy.yml` | Runs inside [Deploy backend](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50861100001) on `master`: success |
| Test and coverage reports | [`quality.yml`](.github/workflows/quality.yml) | pull requests, `master` | [Success](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50861099947): 109 backend and 171 frontend tests, none failed or skipped |
| Payment end-to-end | [`e2e.yml`](.github/workflows/e2e.yml) | pull requests, `master` | [Success](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50861099843): 15 tests, 14 passed, **1 skipped** (frontend proxy check, covered by Vitest) |
| Security and vulnerability scanning | [`security.yml`](.github/workflows/security.yml) | pull requests, `master`, weekly | [Success](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50861100052): CodeQL, gitleaks, Trivy, dependency review. **CodeQL has 1 open alert** (see below) |
| Docker builds, cloud deployment | [`deploy.yml`](.github/workflows/deploy.yml) | `master` | [Success](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50861100001): image boot check, Render deploy hook, smoke tests |
| Production health monitoring | [`production-health.yml`](.github/workflows/production-health.yml) | every 6 hours, manual | [Success](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50858735248) (manual run on `ee1b74e`) |
| Container image publishing | [`publish-images.yml`](.github/workflows/publish-images.yml) | tags `vX.Y.Z`, manual, pull requests (build and scan only) | [Success](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50857327387) (manual run on `ee1b74e`). No version tag has been pushed |
| Dependency updates | [`dependabot.yml`](.github/dependabot.yml) | weekly | Maven, npm, Docker, Compose and Actions; pull requests only, nothing auto-merges |

Measured on those runs: backend line coverage **89.8 %** of 758 lines (gate 80 %), frontend line coverage **54.6 %** (gate 50 %). Both are line coverage only.

**Open CodeQL alert.** `java/spring-disabled-csrf-protection` in `SecurityConfig.java`. CSRF protection is disabled deliberately because the API is stateless and uses header API keys with no cookies. That is a design argument, not a dismissal: the alert stays open for the owner to triage.

**Not claimed.** `master` has no branch protection yet (see [branch-protection guide](docs/branch-protection.md)); actions are pinned to major versions, not commit SHAs; there is no DAST, load or browser end-to-end test; and no GitHub workflow calls the Visa sandbox. Passing scans are not a security assessment.

More evidence and reproducible commands: [TESTING.md](TESTING.md). The Jenkins pipeline definition is described in [JENKINS.md](JENKINS.md).

## Installation and quick start

**Requirements:** Git, Docker with Compose v2. Node 24 is needed only to run the dashboard outside Docker.

```bash
# 1. Clone with the frontend submodule
git clone --recurse-submodules https://github.com/domwokorach/PayFlow-Acceptance-Solution.git
cd PayFlow-Acceptance-Solution
# (existing checkout: git submodule update --init frontend)

# 2. Create local configuration. Keeps an existing .env.
test -f .env || cp .env.example .env

# 3. Build and start PostgreSQL, the API and the dashboard
docker compose up -d --build
docker compose ps
```

The example file already holds the documented localhost-only API key. Replace it if the ports are reachable by anyone else.

```bash
# 4. Health checks
curl -i http://localhost:8081/actuator/health      # expect 200 {"status":"UP"}
curl -i http://localhost:3000/api/health           # expect {"status":"ok","web":"up","api":"up"}

# 5. Open the dashboard (xdg-open on Linux)
open http://localhost:3000
```

A fresh local database is empty. Create a payment with **New payment** in the dashboard, or:

```bash
curl -s -X POST http://localhost:8081/api/v1/payments \
  -H 'Content-Type: application/json' -H 'X-Api-Key: local-only-change-me' \
  -H 'Idempotency-Key: quickstart_0001' \
  -d '{"amountMinor":12500,"currency":"GBP"}'
```

Stop with `docker compose stop`. Use `docker compose down`, never `down -v`, unless you want to delete the database volume. Problems: [docs/troubleshooting.md](docs/troubleshooting.md). Tests and the cloud deployment are covered in [TESTING.md](TESTING.md) and [docs/deployment.md](docs/deployment.md).

## Documentation

| Document | Contents |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | C4 diagrams, payment lifecycle, schema, ledger, idempotency, isolation, events, deployment, trade-offs |
| [API.md](API.md) · [docs/api-reference.md](docs/api-reference.md) | Authentication, examples, status codes · full endpoint reference |
| [TESTING.md](TESTING.md) | Test strategy, commands, executed counts, coverage, CI gates |
| [SECURITY.md](SECURITY.md) | Implemented controls, unimplemented protections, vulnerability reporting |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branching, pull requests, standards |
| [CHANGELOG.md](CHANGELOG.md) · [ROADMAP.md](ROADMAP.md) | History and plans |
| [docs/deployment.md](docs/deployment.md) | Vercel, Render and Neon set-up, cold starts, rollback |
| [docs/troubleshooting.md](docs/troubleshooting.md) | Local, cloud and CI problems |
| [docs/repository-structure.md](docs/repository-structure.md) | File-by-file layout |
| [docs/branch-protection.md](docs/branch-protection.md) | Recommended required checks |
| [JENKINS.md](JENKINS.md) | Jenkins agent and pipeline |
| [.env.example](.env.example) | Safe example configuration |

## Project limitations

PayFlow is a **sandbox portfolio project**. It does not move real funds, handle real card data or settle with any bank, and it is **not a certified production payment platform**.

- No settlement or payouts; no partial capture; one currency (GBP) in the demo.
- One operator account and one read-only demo account; no OAuth2/OIDC, roles or webhooks.
- Backend rate limiting and HTTP security headers are not implemented. See [SECURITY.md](SECURITY.md).
- The Visa sandbox integration is covered by mocked tests only. No external Visa transaction is evidenced by this repository's automated pipeline.
- The repository root holds an older dashboard copy alongside the `frontend/` submodule, which points at this same repository at a pinned commit.
- Free-tier hosting sleeps when idle and has limited allowances.

## Author

**Dominic Wokorach**, [@domwokorach](https://github.com/domwokorach), repository owner and author. Questions and private security reports go through the GitHub profile; see [SECURITY.md](SECURITY.md).

## Licence

Copyright © 2026 PayFlow. All rights reserved. Proprietary: no licence to use, reproduce, distribute or modify the software is granted without written permission. See [LICENSE.md](LICENSE.md) and [COPYRIGHT](COPYRIGHT).
