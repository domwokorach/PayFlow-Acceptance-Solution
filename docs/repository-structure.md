# Repository structure

The platform is kept in one root checkout; `frontend/` is a nested Git repository and contains the maintained Next.js app. The root-level dashboard files are an older duplicate. Generated artifacts and local secrets are omitted below.

## Frontend (`frontend/`)

| Path | Purpose |
|---|---|
| `app/` | Dashboard pages, login, proxy, event stream and API health route |
| `components/` | Dashboard shell, payments, merchants, notifications, charts and shared UI |
| `lib/` | API client, data layer, analytics and live updates |
| `lib/server/` | Server-only API configuration, sessions, allowlist, upstream proxy and logging |
| `tests/` | Vitest unit, component and server-route tests |
| `Dockerfile`, `.dockerignore`, `.env.example`, `.nvmrc`, `.npmrc` | Container, local and runtime configuration |
| `docs/deployment.md` | Vercel and hosted backend setup |

## Backend (`backend/`)

| Path | Purpose |
|---|---|
| `pom.xml`, `Dockerfile`, `.dockerignore` | Maven/Spring Boot build and container image |
| `src/main/java/dev/payflow/api/` | Payment, merchant and event controllers and API errors |
| `src/main/java/dev/payflow/core/` | Payment lifecycle, idempotency, ledger, merchant, dashboard and reconciliation services |
| `src/main/java/dev/payflow/security/` | API-key authentication and startup key registration |
| `src/main/java/dev/payflow/visa/` | Visa sandbox gateway, JWT signing, workflow and reconciliation |
| `src/main/resources/application.yml` | Spring, datasource, port, Actuator and provider configuration |
| `src/main/resources/db/migration/` | Flyway migrations V1–V5 |
| `src/test/` | JUnit unit and Testcontainers integration tests |
| `.env.example` | Backend-only Visa/provider development settings |

## Infrastructure and documentation

| Path | Purpose |
|---|---|
| `docker-compose.yml` | PostgreSQL, Spring Boot API and Next.js dashboard; persistent database volume |
| `Jenkinsfile`, `JENKINS.md` | CI pipeline and Jenkins agent setup |
| `.github/workflows/checks.yml` | GitHub Actions checks |
| `infrastructure/ci/` | Isolated E2E stack, payment-flow tests, report gates and dependency/repository checks |
| `.env.example` | Root Compose interpolation and local dashboard settings |
| `docs/api-reference.md`, `docs/repository-structure.md` | API and repository documentation |
| `Dockerfile` | Legacy root-level dashboard image; Compose instead builds `frontend/Dockerfile` |

Local `.env` files, Visa credentials, PostgreSQL data and generated build output are not source files and must not be committed.
