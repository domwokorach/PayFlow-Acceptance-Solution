# Roadmap

Where the project stands and where it could go. Items under *Completed* are verified in the repository; the others are intentions, not commitments, and no dates are promised. See [CHANGELOG.md](CHANGELOG.md) for history and [ARCHITECTURE.md](ARCHITECTURE.md#13-architecture-trade-offs-and-known-limitations) for the trade-offs behind several items.

## Completed

- **Payments.** Authorise, capture and partial or full refund with enforced state transitions; simulator and Visa Acceptance sandbox providers.
- **Consistency.** Database-serialised, per-merchant idempotency; balanced double-entry ledger; transactional outbox; read-only reconciliation of unknown provider outcomes with a background reconciler.
- **Security model.** Per-merchant hashed API keys, merchant isolation tests, read-only API keys and a read-only public demo account, a hardened server-side proxy, signed-cookie sessions.
- **Dashboard.** Overview, Payments, Merchants, Connectors, Analytics, Reconciliation and Developers pages; live updates over SSE; light and dark themes.
- **Delivery.** Docker Compose stack; Vercel, Render and Neon free-tier deployment; Flyway migrations V1–V6.
- **CI/CD.** Seven GitHub Actions workflows: tests with coverage gates, isolated payment lifecycle E2E, CodeQL, gitleaks, Trivy and dependency review, deployment with smoke tests, scheduled production health checks, GHCR image publishing; Dependabot; a Jenkins pipeline definition.
- **Documentation.** Architecture, API, testing and security documents, and a branch-protection guide.

## In progress

- **Triage the open CodeQL alert** (`java/spring-disabled-csrf-protection`) in the Security tab.
- **Apply branch protection** to `master` using [docs/branch-protection.md](docs/branch-protection.md) (`infrastructure/ci/apply-branch-protection.sh` is a dry run by default).
- **Dependabot backlog.** Seven open pull requests, including major-version bumps (TypeScript, Spring Boot, Motion), need review.

## Planned engineering improvements

| Area | Improvement |
|---|---|
| Security | OAuth2/OIDC sign-in and role-based access; backend rate limiting; HTTP security headers (CSP, frame options); GitHub private vulnerability reporting; pin Actions to commit SHAs; a threat model; an external review before any live use |
| Data integrity | Enforce ledger balance in the database; reconciliation batch jobs |
| Payments | Partial capture; multiple currencies; settlement and payout simulation; webhooks |
| Resilience | Provider timeouts, retries and circuit breakers; a shared event broker so the API can run on more than one instance |
| Testing | Browser end-to-end tests (Playwright); an automated accessibility audit; load and performance benchmarks; a gated, approval-protected Visa sandbox test |
| Repository | Remove the legacy dashboard copy at the repository root; resolve the self-referencing `frontend` submodule; tag releases and publish versioned images |
| Operations | Alerting on the production health workflow; ADRs for the major decisions |
