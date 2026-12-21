# Architecture

This document describes how PayFlow is built and why. Statements are taken from the source in this repository; file paths are relative to the repository root. PayFlow is a **sandbox** system: nothing here processes real funds. Start with the [README](README.md) for the overview.

Contents: [System context](#1-system-context-c4-level-1) · [Containers](#2-containers-c4-level-2) · [Frontend to backend](#3-frontend-to-backend-communication) · [Payment lifecycle](#4-payment-transaction-lifecycle) · [Database](#5-database-schema-and-flyway-migrations) · [Ledger](#6-double-entry-ledger) · [Idempotency](#7-idempotency-and-transaction-consistency) · [Merchant isolation](#8-merchant-data-isolation) · [Authentication](#9-api-authentication-and-jwt-signing) · [Events](#10-event-streaming-and-real-time-updates) · [Deployment](#11-cloud-deployment-architecture) · [Scalability](#12-scalability-considerations) · [Trade-offs](#13-architecture-trade-offs-and-known-limitations)

## 1. System context (C4 level 1)

```mermaid
flowchart TB
  op(["Operator<br/>signs in with the dashboard account"])
  demo(["Reviewer<br/>signs in with the read-only demo account"])
  dev(["Developer<br/>calls the API with a merchant key"])
  pf["PayFlow Acceptance Solution<br/>sandbox payment acceptance"]
  visa["Visa Acceptance sandbox<br/>external test API"]
  gh["GitHub Actions<br/>CI, scans, deploy, health checks"]

  op --> pf
  demo --> pf
  dev --> pf
  pf -->|"authorise, capture, refund, status lookups (optional)"| visa
  gh -->|"tests, deploy hook, read-only health checks"| pf
```

## 2. Containers (C4 level 2)

```mermaid
flowchart LR
  B([Browser])

  subgraph Vercel["Vercel (Hobby)"]
    PG["Page gate<br/>proxy.ts"]
    AU["/api/auth/*<br/>login, logout, session, demo"]
    PX["/api/[...path]<br/>allowlisted proxy"]
    ST["/api/events/stream<br/>SSE relay"]
    HL["/api/health"]
  end

  subgraph Render["Render (free, Docker)"]
    SEC["API-key filter<br/>SecurityConfig"]
    CT["Controllers<br/>/api/v1"]
    SV["Services<br/>payment, merchant,<br/>dashboard, reconciliation"]
    EV["Event outbox<br/>and SSE hub"]
    RC["Visa workflow and<br/>pending reconciler"]
  end

  DB[("Neon PostgreSQL<br/>Flyway V1-V6")]
  VS["Visa Acceptance<br/>sandbox"]

  B --> PG
  B --> AU
  B --> PX
  B --> ST
  PX -->|"X-Api-Key"| SEC
  ST -->|"X-Api-Key"| SEC
  HL -->|"/actuator/health"| SEC
  SEC --> CT --> SV
  SV --> DB
  SV --> EV --> DB
  SV --> RC -.->|"HTTPS + JWT"| VS
  RC --> DB
```

| Container | Technology | Responsibility |
|---|---|---|
| Dashboard | Next.js 16 App Router, React 19, MUI | Pages, session handling, allowlisted proxy, SSE relay, health endpoint |
| API | Spring Boot 4.1, Java 21, Spring JDBC | Payment state machine, ledger, idempotency, merchant isolation, events, reconciliation |
| Database | PostgreSQL 17, Flyway | Single source of truth, schema constraints, serialisation of idempotent writes |
| Provider | Simulator (in process) and Visa Acceptance sandbox | Authorisation, capture and refund outcomes |

Local development runs all three services under Docker Compose (`docker-compose.yml`): `postgres:17-alpine` (not published to the host), the API on `127.0.0.1:8081` and the dashboard on `127.0.0.1:3000`, each with a health check and ordered start-up.

## 3. Frontend-to-backend communication

The browser never calls the API and never holds a key. It calls same-origin `/api/*` routes on the Next.js server:

1. **Session check.** Pages redirect to `/login`; API routes return 401 without a valid session. Misconfiguration fails closed with 503 (`frontend/proxy.ts`, `frontend/lib/server/auth.ts`).
2. **Allowlist.** Only the documented routes and methods are forwarded; anything else is 404 or 405 (`frontend/lib/server/policy.ts`).
3. **Mutation guards.** Same-origin check (`Sec-Fetch-Site` / `Origin`), 16 KiB body limit, 512-character query limit, idempotency key length limit.
4. **Header rebuild.** Upstream headers are built from scratch: the server adds `X-Api-Key` and passes the `Idempotency-Key`. No browser header reaches the API.
5. **Role selection.** Operator sessions use `PAYFLOW_DEMO_API_KEY`; demo sessions use `PAYFLOW_DEMO_VIEWER_API_KEY`, and the proxy refuses every non-GET request for them before the backend refuses them again.
6. **Response handling.** Upstream 5xx bodies are replaced with a generic message; 4xx validation bodies pass through. A network failure becomes "Payment API unavailable", a timeout 504.

There is no separate gateway service: the Next.js proxy fills that role. The backend therefore needs no CORS configuration.

## 4. Payment transaction lifecycle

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
  API->>DB: Lock idempotency key, compare fingerprint
  alt provider SIMULATED
    API->>DB: Insert payment AUTHORIZED or DECLINED + event
  else provider VISA_SANDBOX
    API->>DB: Persist intent, status PENDING_AUTHORIZATION
    API->>V: Authorise (outside the database transaction)
    V-->>API: Outcome
    API->>DB: Commit AUTHORIZED, DECLINED or REVIEW_REQUIRED
  end
  API-->>UI: 201 PaymentView
  Op->>UI: Capture
  UI->>API: POST /payments/{id}/capture
  API->>DB: One transaction: CAPTURED + balanced journal + event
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

| Rule | Behaviour | Where |
|---|---|---|
| Validation | `amountMinor` positive and at most 100,000,000; currency three capitals (GBP only in the demo); `provider` is `SIMULATED` or `VISA_SANDBOX` | `model/PaymentDtos.java`, `PaymentPolicy.java` |
| Capture | Only from `AUTHORIZED`; full amount only | `PaymentService.java` |
| Refund | From `CAPTURED` or `PARTIALLY_REFUNDED`; over-refund returns 409 | `PaymentService.java` |
| Unknown provider outcome | `REVIEW_REQUIRED`; never blindly retried; a background reconciler runs read-only lookups for operations awaiting the provider | `visa/VisaPaymentWorkflow.java`, `PendingReconciler.java` |
| Settlement | Not implemented | — |

## 5. Database schema and Flyway migrations

Flyway applies migrations at API start-up (`backend/src/main/resources/db/migration/`). They are forward-only.

| Migration | Adds |
|---|---|
| `V1__init.sql` | `merchants`, `payments` (status and amount check constraints), `refunds`, `ledger_entries`, `idempotency_keys`, indexes on merchant, status and journal |
| `V2__visa_sandbox.sql` | Extended payment statuses, provider reference columns, refund status, `visa_operations` |
| `V3__domain_events_audit.sql` | `domain_events` (transactional outbox; `seq` is the SSE event id) and append-only `audit_log` |
| `V4__api_keys.sql` | `api_keys` holding SHA-256 digests with a revocation timestamp |
| `V5__merchant_profile.sql` | Merchant contact and business fields, non-blank display name, merchant events |
| `V6__api_key_read_only.sql` | `api_keys.read_only` for the public demo key |

```mermaid
erDiagram
  merchants ||--o{ payments : owns
  merchants ||--o{ api_keys : "authenticates with"
  merchants ||--o{ idempotency_keys : scopes
  merchants ||--o{ domain_events : emits
  payments ||--o{ refunds : has
  payments ||--o{ ledger_entries : "journals"
  payments ||--o{ visa_operations : "provider calls"
  payments ||--o{ audit_log : records
```

Database constraints back the application rules: positive amounts, an upper-case currency pattern, a status whitelist, and `refunded_amount_minor <= amount_minor`.

## 6. Double-entry ledger

Each capture and each refund writes one **journal**: two `ledger_entries` rows sharing a `journal_id`, with equal amounts, one `DEBIT` and one `CREDIT` (`backend/.../core/Ledger.java`).

| Operation | Debit | Credit |
|---|---|---|
| Capture | `MERCHANT_CLEARING` | `MERCHANT_PAYABLE` |
| Refund | `MERCHANT_PAYABLE` | `MERCHANT_CLEARING` |

The journal is inserted in the same transaction as the status change. For Visa sandbox payments, entries post only when the capture or refund is **confirmed**, not when requested. `ReconciliationService` recomputes, in SQL over all records, the number of unbalanced journals and any payment whose status, refunds, provider operations and ledger disagree. The invariant is enforced by application code and checked by reconciliation; **it is not yet a database constraint** (see [ROADMAP.md](ROADMAP.md)).

## 7. Idempotency and transaction consistency

`Idempotency.execute` runs inside the caller's transaction:

1. Validate the key (8–128 of letters, digits, `-`, `_`).
2. `INSERT … ON CONFLICT (merchant_id, idempotency_key) DO NOTHING` with a SHA-256 fingerprint of the request description.
3. `SELECT … FOR UPDATE` on that row. Concurrent requests with the same key queue here, so exactly one performs the work.
4. Different fingerprint: 409. Stored response id: replay by returning the **current projection** of that payment (not a cached HTTP response). Otherwise run the work and store the response id.

Keys are scoped per merchant, so two merchants can use the same key independently. The E2E suite fires 8 parallel duplicate creates and 6 parallel captures and requires exactly one of each to succeed. Payment-row locks (`FOR UPDATE`) serialise capture and refund on one payment.

Provider calls (Visa sandbox) are made **outside** the database transaction, so a slow provider never holds database locks. The intent is persisted first; the outcome is committed afterwards; an unknown outcome parks the payment for read-only reconciliation instead of risking a second charge.

## 8. Merchant data isolation

Isolation is enforced by the API, never by client input.

- `ApiKeyFilter` resolves the presented key to a caller (merchant id and read-only flag) and stores it in the security context. Missing or revoked key: 401.
- `MerchantContext.current()` supplies the merchant id to every query. Payment, refund, ledger, event, audit and idempotency queries include `merchant_id`.
- The browser cannot choose a merchant or supply a key.
- `MerchantIsolationIntegrationTest` and the E2E suite check that two merchants cannot read, capture, refund, list or edit each other's payments or profile, and that the event stream is per merchant.

## 9. API authentication and JWT signing

Two separate mechanisms exist and should not be confused:

| Mechanism | Direction | Detail |
|---|---|---|
| Dashboard session | Browser to Next.js | Single operator account (plus an optional read-only demo account). HMAC-SHA-256 signed token, 8 hours, `HttpOnly`, `SameSite=Lax`, `Secure` and `__Host-` prefix in public mode (`frontend/lib/server/session.ts`) |
| API key | Next.js (or any client) to API | `X-Api-Key` (also `X-Demo-Api-Key` or `Authorization: Bearer`). Stored as SHA-256 digests, revocable, minimum length 16 (32 in strong-key mode). Read-only keys lack `SCOPE_WRITE`, so `SecurityConfig` refuses every non-GET request |
| Visa JWT | API to Visa sandbox (outbound) | HS256 with a shared secret, 60-second lifetime; POST tokens carry a SHA-256 digest of the exact body bytes (`visa/VisaJwtSigner.java`) |

The backend itself is stateless: no cookies or sessions. That is why CSRF protection is disabled there, and why CodeQL reports `java/spring-disabled-csrf-protection`, which is left open for triage ([SECURITY.md](SECURITY.md)). The dashboard's own cookie session is protected by the same-origin checks in the proxy.

## 10. Event streaming and real-time updates

```mermaid
flowchart LR
  TX["State change<br/>(one transaction)"] --> OB[("domain_events<br/>outbox row")]
  OB --> HUB["EventStream<br/>in-memory subscribers"]
  HUB -->|"SSE, per merchant,<br/>heartbeat every 15 s"| RELAY["Next.js relay<br/>ends after ~270 s"]
  RELAY --> BR["Browser connectLive()<br/>reconnects with Last-Event-ID"]
```

- An event row is written in the same transaction as the change, so an event can never describe a rolled-back change. `seq` doubles as the SSE `Last-Event-ID`.
- A subscriber registers **before** replaying, so nothing committed during replay is lost. If a client is too far behind, it is told to resynchronise and refetches everything.
- Vercel functions cannot stream forever, so the relay ends each stream after about 270 s (function limit 300 s); the browser reconnects and replays missed events. While the stream is down the dashboard polls every 15 s.

## 11. Cloud deployment architecture

```mermaid
flowchart LR
  user([Browser]) -->|HTTPS| vercel["Vercel Hobby<br/>Next.js dashboard"]
  vercel -->|"HTTPS + X-Api-Key"| render["Render free web service<br/>Spring Boot (Docker)"]
  render -->|"JDBC over TLS, direct endpoint"| neon[("Neon free PostgreSQL")]
  render -.->|"sandbox host only"| visa["Visa Acceptance sandbox"]
  gh["GitHub Actions<br/>deploy.yml on master"] -->|"deploy hook"| render
  gh -->|"GET-only checks"| vercel
  gh -->|"tag or manual"| ghcr[("GHCR images")]
```

- Vercel deploys the dashboard from its Git integration. `deploy.yml` tests, builds and boots the backend image, calls the Render deploy hook, waits for `UP` and runs smoke tests. Images published to GHCR are not deployed anywhere; Render builds `backend/Dockerfile` itself.
- **Why Render rather than Vercel containers for the API:** PayFlow needs a long-lived JVM for the 15-second SSE heartbeat, the in-memory event hub and the scheduled reconciler. Request-scoped, scale-to-zero containers do not run that background work between requests. Render's free tier runs the existing Dockerfile as an ordinary process.
- **Free-tier behaviour:** Render sleeps after about 15 minutes idle and takes about a minute to wake; Neon suspends after about 5 minutes. The backend retries the first Flyway connection for about 50 seconds, waits up to 30 seconds for a suspended database, recycles pooled connections after 4 minutes, and polls the reconciler every 10 minutes in the cloud (30 seconds locally). The dashboard shows an offline banner and retries with back-off. No uptime pinger is used, deliberately.

Set-up, rollback and troubleshooting: [docs/deployment.md](docs/deployment.md), [docs/troubleshooting.md](docs/troubleshooting.md).

## 12. Scalability considerations

What would have to change to scale beyond a demo:

- **Event hub.** `EventStream` keeps subscribers in memory, so it works on one API instance. Several instances would need a shared broker (for example PostgreSQL `LISTEN/NOTIFY`, or a message bus fed from the outbox).
- **Reconciler.** It runs inside the API process; multiple instances need leader election or row-level claiming.
- **Database.** Connection pool is small (`DB_POOL_SIZE`, 3 on Render) for the free tier. Dashboard aggregates are computed on demand in SQL and would need materialised views or caching at volume.
- **Rate limiting.** The login limiter is per server instance and only a brake; a platform rule is advised.
- **No load testing** has been performed, so no throughput figure is claimed.

## 13. Architecture trade-offs and known limitations

| Decision | Benefit | Cost |
|---|---|---|
| Server-side proxy instead of calling the API from the browser | No browser-visible secret, no CORS, one place for allowlist and limits | The dashboard is on the request path; cold starts show up as proxy timeouts |
| API keys instead of OAuth2/OIDC | Simple, testable, per-merchant isolation | One operator account, no roles, no per-user audit identity |
| Stateless API with CSRF disabled | No ambient credential to forge | A static-analysis alert stays open and needs justification |
| Ledger checked by reconciliation, not constrained in the database | Simple to reason about and test | A direct SQL write could unbalance it |
| Provider call outside the transaction | No long database locks | Needs the pending-state and reconciliation machinery |
| In-memory event hub | No extra infrastructure | Single-instance only |
| Free hosting | $0 demo | Sleep and wake delays, usage allowances |

Other known limitations: no settlement or payouts, no partial capture, GBP only, no webhooks, no HTTP security headers set by the application, and a legacy dashboard copy at the repository root next to the `frontend/` submodule. The submodule URL in `.gitmodules` points at this same repository, so `frontend/` is this repository checked out at a pinned commit; `quality.yml` fails if the pin is missing or unpublished. Layout details: [docs/repository-structure.md](docs/repository-structure.md).
