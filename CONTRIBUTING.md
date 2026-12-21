# Contributing

Thank you for your interest in PayFlow. This is a proprietary, single-maintainer portfolio project, so read the licence note first.

## Before you start

- **Licence.** The code is proprietary ([LICENSE.md](LICENSE.md), [COPYRIGHT](COPYRIGHT)). No right to copy, modify or redistribute it is granted without written permission, so **agree any contribution with the repository owner ([@domwokorach](https://github.com/domwokorach)) before you invest time in it.** Open an issue to discuss, or use the contact route in [SECURITY.md](SECURITY.md) for anything security-related. Do not report vulnerabilities in public issues.
- **Scope.** PayFlow is a sandbox. Changes must never add real card handling or real-fund movement, and must not claim a certification the project does not hold.
- **Never commit secrets.** Use git-ignored `.env` files; the repository only carries [`.env.example`](.env.example).

## Set-up

```bash
git clone --recurse-submodules https://github.com/domwokorach/PayFlow-Acceptance-Solution.git
cd PayFlow-Acceptance-Solution
test -f .env || cp .env.example .env
docker compose up -d --build        # full local stack, see README
```

Requirements: Docker with Compose v2; Node `^24.15.0` (`nvm use` reads `.nvmrc`); JDK 21 and Maven 3.9 for the backend without Docker. Full steps: [README](README.md#installation-and-quick-start).

## Branching

- `master` is the default and the deployed branch. Every push to it triggers the backend deployment, so it must stay green.
- Branch from `master` and use a short, typed prefix as the history already does: `feature/…`, `fix/…`, `docs/…`, `a11y/…`. Dependabot uses `dependabot/…`.
- Do not push directly to `master`. Open a pull request. (Branch protection is documented in [docs/branch-protection.md](docs/branch-protection.md) but not yet applied, so this is a convention, not a technical block.)
- Merge pull requests with **merge commits**, not squash or rebase, so the commit pinned by the `frontend` submodule stays reachable from `master`.

## Pull requests

1. Keep a pull request to one concern, with a description of what changed, why, and how you verified it.
2. Include tests for behaviour changes and update the affected documentation in the same pull request.
3. Make sure these workflows pass: `checks.yml`, `quality.yml`, `e2e.yml`, `security.yml`, plus `publish-images.yml` when Docker or dependency files change. See [TESTING.md](TESTING.md#ci-quality-gates).
4. Report results honestly. A skipped or unrun check is not a pass.
5. Do not change a working CI/CD workflow without a clear reason stated in the pull request.

## Code standards

| Area | Standard |
|---|---|
| Frontend | TypeScript strict mode, ESLint, MUI theme tokens rather than hard-coded colours. Server-only code stays in `frontend/lib/server/`. Never prefix a secret with `NEXT_PUBLIC_`. |
| Backend | Java 21, Spring conventions, Bean Validation for input. State changes, ledger writes and events share one transaction. Every query is scoped by merchant. |
| Database | New Flyway migration per change (`V7__….sql`, forward-only); never edit an applied migration. |
| API | Money as integer minor units; writes need `Idempotency-Key`; errors use the `{"error": …}` shape. Update [API.md](API.md) and [docs/api-reference.md](docs/api-reference.md). |
| Security | Fail closed. New routes pass through the proxy allowlist and API authorisation. Log identifiers and outcomes, never bodies, headers or secrets. |
| Commits | A short imperative summary line (for example "Add refund validation"). |
| Documentation | British English. Verify commands and links before documenting them. Describe what exists, state limitations, and make no unverified claims. |

## Testing before you push

```bash
# Frontend (Node 24)
cd frontend && npm ci && npm run typecheck && npm run lint:eslint && npm run test:ci && npm run build

# Backend (Docker must be running for Testcontainers)
cd backend && mvn -B -ntp -Pci verify

# Isolated payment lifecycle (Docker)
infrastructure/ci/e2e-backend.sh
```

Coverage gates are 80 % (backend) and 50 % line coverage (frontend); do not lower them to make a change pass. Details: [TESTING.md](TESTING.md).

## Dependencies

Dependabot opens weekly pull requests for Maven, npm, Docker, Compose and GitHub Actions. Review them like any other change. Nothing auto-merges. The `frontend` submodule pin is updated deliberately: `git -C frontend fetch && git -C frontend checkout <commit>`, then commit the `frontend` change.
