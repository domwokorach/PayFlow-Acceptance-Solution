# Changelog

Notable changes to PayFlow Acceptance Solution, compiled from the Git history and merged pull requests. The project has **no tagged releases yet** (no version tag has been pushed and no GitHub release exists), so entries are grouped by date. Each item was checked against a commit or pull request; days with only unlabelled "Commit" messages are summarised from the files they changed. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Security
- Resolved the five open Dependabot alerts (all dev-only, via the ESLint toolchain): `cross-spawn` 7.0.6 → 7.1.2 (GHSA-ghv9-86vm-4v8m critical, GHSA-m6qr-m48x-3xhh and GHSA-w3gc-668g-rf8f high) and `minimatch` 10.2.6 → 11.0.20 (GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4 medium). Fixed by updating `typescript-eslint` 8.72.2 → 8.77.0 and re-resolving `cross-spawn` within its existing `^7.0.6` range; no npm overrides. The unaffected `minimatch` 3.1.5 used by ESLint is unchanged. `npm audit` reports 0 vulnerabilities. The `frontend` submodule pointer is updated so CI, which installs from the submodule, uses the patched lockfile.

### Fixed
- Production connectivity: `/api/health` waited only 5 seconds for the API, so it reported "down" for the whole of a free-tier cold start (about a minute); it now waits for `PAYFLOW_API_TIMEOUT_MS`. Failed reads back off exponentially (5s, 10s, 20s, 30s) instead of a flat poll, credential failures are not retried, and everything refreshes automatically on recovery. The event stream can no longer queue two reconnects. Payment mutations are still never retried automatically.

### Added
- System status (Settings > System status, `/settings/status`) and a compact availability strip on the Overview. `GET /api/status` runs read-only checks on the server (backend health, authenticated reads for the payment API, database, merchants and reconciliation, and the backend's provider health for the Visa sandbox); the browser adds its own event-stream state. A service is Available only after a check succeeded, unverifiable services are Unknown or Not configured, and the response carries no hostnames, keys or upstream payloads. Polling is bounded (30s on the page, 2 minutes on the Overview, visible tab only) and concurrent refreshes share one set of probes.
- Connection states (Live, Connecting, Reconnecting, Offline, Authentication failed) in the header and banner, with a disconnect icon, a retry countdown, "Retry now" and the last sync time; Clock Ring loading states with reduced-motion support; a branded 404 page.
- Professional documentation set: new README, ARCHITECTURE, API, TESTING, CONTRIBUTING, ROADMAP and this changelog; rewritten SECURITY; troubleshooting and deployment guides; fresh screenshots of the live read-only demo.

### Changed
- `.env.example` now works as the starting point for Docker Compose and lists hosted-deployment variables by name only.
- SECURITY now states that GitHub private vulnerability reporting is not enabled.

## 2026-12-21

### Added
- **CI/CD and DevSecOps** (PR #7): security scanning (CodeQL, gitleaks, Trivy, dependency review), quality reports with coverage gates, isolated payment-lifecycle E2E, scheduled production health checks, GHCR image publishing, Dependabot, branch-protection guide.
- **Read-only API keys and a read-only demo account** (PRs #5, #6): migration `V6__api_key_read_only.sql`, a synthetic-data demo merchant, a redesigned sign-in page, and a dashboard that distinguishes credential, permission and network failures.
- Render blueprint (`render.yaml`) and the deployment workflow for the free-tier hosted API.

### Changed
- Visa JWTs now carry per-request claims and the merchant-id HTTP header is dropped.
- The dashboard tolerates API cold starts (offline banner, retries, stale-figure labelling).

### Fixed
- Backend and frontend images rebuilt on patched bases (`apk upgrade`; npm, corepack and yarn removed from the frontend runtime image) after Trivy found fixable HIGH vulnerabilities.
- Maven build output (`backend/target/`) is no longer tracked.
- README corrected to report CodeQL's one open alert accurately (PR #20); the E2E image build retries once on transient network failures.

## 2026-12-04 to 2026-12-15

### Added
- The Spring Boot backend entered this repository (restored from the project's local Jenkins snapshot): payments API, double-entry ledger, idempotency, Visa Acceptance sandbox provider, merchant API keys, transactional outbox with SSE, Flyway migrations V1 to V5, Docker Compose stack, the `Jenkinsfile` and the first GitHub Actions workflow (`checks.yml`).
- Isolated end-to-end stack and payment-flow script, report verification and repository-hygiene checks (`infrastructure/ci/`).

### Changed
- Next.js configuration and dependency updates; `AGENTS.md` added for Next.js guidance.

## 2026-11-27

### Added
- Node 24 LTS standard (`.nvmrc`), Vitest JUnit and Cobertura reporting.
- Jenkins CI/CD pipeline screenshot; API reference and repository-structure documents.

### Changed
- README audited and rewritten against the source.

## 2026-11-24

### Security
- Dashboard proxy hardened for public deployment: signed sessions, route allowlist, same-origin checks, size limits, fail-closed configuration.

## 2026-11-15 to 2026-11-16

### Added
- Initial Next.js payment-acceptance dashboard (Overview, Payments, Merchants, Developers and related pages), the PayFlow logo, screenshots and the first README.
