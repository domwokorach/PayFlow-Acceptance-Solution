# Branch protection and quality gates

**Status: recommendation only.** These rules are *not* applied automatically (changing repository settings is the owner's decision), and `master` is currently unprotected. Until they are applied, the gates below still run on every pull request and on every push to `master`, but nothing stops a direct push. `infrastructure/ci/apply-branch-protection.sh` applies exactly this document with the GitHub CLI.

## Why these checks

`master` triggers the production deployment (`deploy.yml`: Render deploy hook, then live smoke tests). A change should therefore reach `master` only through a pull request whose checks passed.

## Required status checks

Select these in *Settings → Branches → Branch protection rule → Require status checks to pass*. Names are the job names shown on a pull request.

| Gate | Check name | Workflow | What it enforces |
|---|---|---|---|
| Build and test (original) | `backend`, `frontend` | `checks.yml` | `mvn test`; `tsc`, ESLint, Vitest, `next build` |
| Reported tests and coverage | `Backend tests and coverage` | `quality.yml` | ≥ 100 backend tests, none skipped, key suites present, ≥ 80 % line coverage (JaCoCo) |
| | `Frontend tests and coverage` | `quality.yml` | ≥ 150 frontend tests, none skipped, key suites present, ≥ 50 % line coverage (V8) |
| Submodule integrity | `Frontend submodule is pinned to a valid commit` | `quality.yml` | `frontend` is a gitlink, checked out at the pinned commit, and the commit exists on the remote |
| Payment behaviour | `Payment lifecycle (simulator, isolated)` | `e2e.yml` | authorise, capture, refund, idempotency, merchant isolation, ledger reconciliation, read-only demo key cannot mutate |
| Static analysis | `CodeQL (java-kotlin)`, `CodeQL (javascript-typescript)` | `security.yml` | CodeQL `security-extended` queries |
| Secrets | `Secret scanning (gitleaks)` | `security.yml` | no secrets anywhere in Git history; no tracked `.env` or key files |
| Dependencies | `Dependency scan (Maven and npm)`, `Dependency review (new vulnerable dependencies in the PR)` | `security.yml` | no fixable HIGH/CRITICAL vulnerabilities; no new HIGH+ dependency in a PR |
| Containers | `Container scan (backend)`, `Container scan (frontend)` | `security.yml` | no fixable HIGH/CRITICAL vulnerabilities in either image |
| Image build | `Image (backend)`, `Image (frontend)` | `publish-images.yml` | images build and pass the scan before they could be published |

Not required (by design): `Production health` (scheduled, tests the live site, not the change) and `Deploy backend` (runs *after* merge).

Note: `publish-images.yml` only runs on pull requests that touch Docker, Maven, workflow or submodule files. A required check that never runs blocks a PR forever, so require `Image (…)` only if you accept that, or drop the `paths:` filter in that workflow first.

## Branch rule settings for `master`

- Require a pull request before merging. The script sets **0 required approvals** because this is a solo repository (GitHub does not let authors approve their own pull request); raise it to 1 as soon as there is a second maintainer. Keep the pull request either way so the checks run.
- Dismiss stale approvals when new commits are pushed; require approval of the most recent push.
- Require conversation resolution before merging.
- Require status checks to pass, and require branches to be **up to date** before merging.
- Do **not** require linear history, and merge with merge commits: the frontend submodule pin must stay reachable from `master`, which squash or rebase merges would break. Signed commits are optional but recommended.
- Do not allow force pushes; do not allow deletions; include administrators.
- Restrict who can push to matching branches.
- Do **not** automatically delete the head branch of a merged pull request if the submodule pin points at a commit that exists only on that branch. The `submodule-pin` check fails if it does.

## Repository settings that support the gates

- Dependency graph and Dependabot alerts: **enabled** (needed by *Dependency review*; enabled with this change).
- Secret scanning and push protection: **enabled** (already on).
- Code scanning: enabled by the first CodeQL upload. Require *Code scanning results* with severity threshold **High or higher** if you want alerts, not only the job, to block merges.
- Actions → General → *Workflow permissions*: **read repository contents** by default; workflows request extra permissions per job.
- Environments: keep `production` (used by `deploy.yml`) with required reviewers if you want a manual approval before each deployment.
- Dependabot security updates: enable in *Settings → Code security* (separate from the version updates configured in `.github/dependabot.yml`).

## Visa sandbox tests

No workflow calls the Visa sandbox. If one is ever added, it must be: `workflow_dispatch` only (never `pull_request`, `push` or `schedule`), bound to a dedicated GitHub **environment** with required reviewers and its own secrets, name the sandbox in the job title, and never run against production credentials.

## Applying it

```bash
infrastructure/ci/apply-branch-protection.sh            # prints the request
infrastructure/ci/apply-branch-protection.sh --apply    # sends it (needs repository admin)
```
