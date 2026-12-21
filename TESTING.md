# Testing

How PayFlow is tested, how to reproduce each check, and what the latest automated runs recorded. Back to the [README](README.md).

## Evidence and its limits

All counts below were read from GitHub Actions runs on `master` at commit `e4424e3` (21 December 2026) and from the JUnit and coverage artifacts those runs uploaded:

| Run | Link |
|---|---|
| Quality reports | [50861099947](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50861099947) |
| Payment lifecycle E2E | [50861099843](https://github.com/domwokorach/PayFlow-Acceptance-Solution/actions/runs/50861099843) |

Re-read those runs, or the latest ones, rather than trusting a number here if it is old. Coverage is **line coverage only**. Nothing on this page measures security, load or accessibility beyond what is stated.

## Strategy

| Layer | Purpose | Tooling |
|---|---|---|
| Backend unit | Pure rules: payment policy, idempotency, validation, key policy, Visa JWT and gateway | JUnit 5, Mockito |
| Backend integration | Real PostgreSQL, real HTTP, Flyway migrations, security filter, events | Spring Boot Test, Testcontainers PostgreSQL 17 |
| Frontend unit and component | Proxy policy, configuration, sessions, live updates, payment UI, notifications, contrast | Vitest, Testing Library, jsdom |
| End-to-end payment lifecycle | A disposable stack exercised over HTTP | Python standard library, Docker |
| Static and security checks | Type safety, lint, SAST, secrets, dependencies, images | `tsc`, ESLint, CodeQL, gitleaks, Trivy |

The Visa sandbox gateway is **mocked** in every automated suite, so no test can reach Visa.

## Backend (JUnit, Testcontainers, JaCoCo)

**Latest run: 109 tests in 14 suites, 0 failed, 0 skipped. Line coverage 89.8 % of 758 lines (gate 80 %).**

| Suite | Tests | Kind | Covers |
|---|---|---|---|
| `RequestValidationTest` | 30 | unit | Request DTO validation |
| `MerchantApiIntegrationTest` | 12 | integration | Merchant endpoints, profile updates |
| `IdempotencyTest` | 10 | unit | Key format, fingerprinting, replay and conflict |
| `VisaPaymentWorkflowIntegrationTest` | 9 | integration | Visa workflow with the gateway mocked: full lifecycle, idempotent replay never recalls the provider, concurrent captures post the ledger once, ambiguous failures need review and are never retried |
| `MerchantIsolationIntegrationTest` | 8 | integration | Cross-merchant access refused, including events |
| `PaymentEventsIntegrationTest` | 7 | integration | Every state change writes an ordered event; a rolled-back transaction emits none |
| `VisaAcceptanceGatewayTest` | 7 | unit | Provider request and response mapping |
| `MerchantServiceTest` | 6 | unit | Merchant rules |
| `DemoViewerSeederIntegrationTest` | 5 | integration | Demo seeding touches only the named merchant; the read-only key cannot write by any route, method or header; operator and viewer never see each other's data |
| `PaymentPolicyTest` | 4 | unit | State transitions |
| `SseStreamIntegrationTest` | 4 | integration | Stream requires a key; live event after commit; replay of missed events in order; resync when the cursor is ahead |
| `VisaJwtSignerTest` | 3 | unit | JWT claims and body digest |
| `ApiKeyPolicyTest` | 2 | unit | Key strength rules |
| `VisaConfigTest` | 2 | unit | Provider configuration |

Authentication and authorisation are covered by `MerchantIsolationIntegrationTest`, `MerchantApiIntegrationTest` and the E2E suite (401 without a key, 403 for the read-only key, no cross-merchant access).

**Run it** (JDK 21, Maven 3.9, Docker running for Testcontainers):

```bash
cd backend
mvn -B -ntp test                 # unit and integration tests
mvn -B -ntp -Pci verify          # as CI does: adds the JaCoCo agent and reports
open target/site/jacoco/index.html
```

## Frontend (Vitest)

**Latest run: 171 tests in 13 files, 0 failed, 0 skipped. Line coverage 54.6 % (611 of 1,118 lines; gate 50 %).**

| File | Tests | Covers |
|---|---|---|
| `notification-utils.test.ts` / `notifications-ui.test.tsx` | 24 / 24 | Notification logic and UI |
| `demo-account.test.ts` | 23 | Read-only demo account configuration and sign-in |
| `server-routes.test.ts` | 23 | Proxy allowlist, same-origin check, upstream handling |
| `contrast.test.ts` | 13 | Colour contrast |
| `server-config.test.ts` | 12 | Fail-closed configuration |
| `merchants.test.ts` | 12 | Merchant helpers |
| `payment-ui.test.tsx` | 11 | Create, capture and refund flows |
| `countup.test.ts` | 9 | Count-up animation maths |
| `server-session-policy.test.ts` | 9 | Session signing, expiry, login throttling |
| `live.test.ts` | 8 | SSE reconnect, de-duplication, resume |
| `login-form.test.tsx` | 2 | Login form |
| `hydration.test.tsx` | 1 | No hydration mismatch |

**Run it** (Node `^24.15.0`; the `frontend/` submodule must be checked out):

```bash
cd frontend
npm ci
npm run typecheck && npm run lint:eslint
npm test                 # vitest run
npm run test:ci          # adds V8 coverage and reports/junit.xml
```

## End-to-end payment lifecycle

`infrastructure/ci/e2e-backend.sh` creates a private Docker network, a PostgreSQL container on tmpfs and the backend image built from the commit, with freshly generated random keys. Visa is disabled and no provider credentials exist in the job, so only the simulator is reachable. `infrastructure/ci/e2e_payment_flow.py` then runs.

**Latest run: 15 tests, 14 passed, 0 failed, 1 skipped.**

| Area | Checks |
|---|---|
| Authorisation | Create, decline path, validation, authentication enforced |
| Capture and refunds | Capture once only; partial then full refund; over-refund refused; declined payments cannot be captured or refunded |
| Idempotency | Same key returns the same payment; different body conflicts; 8 parallel duplicate creates yield one payment; 6 parallel captures succeed exactly once |
| Merchant isolation | Two merchants cannot read, capture, refund, list or edit each other's data; keys are scoped per merchant |
| Ledger | Dashboard volumes move by exactly the captured and refunded amounts; reconciliation shows 0 unbalanced journals |
| Read-only demo | The demo key reads, and create, capture, refund, reconcile, edit and delete return 403 with data unchanged |
| Events and provider mapping | Live events follow changes; `VISA_SANDBOX` reports "not configured" (503) |

The **skipped** test is the Next.js proxy check, which needs the frontend container. It is counted and shown, not hidden; the proxy is covered by the Vitest suites. The production health workflow never repeats the read-only mutation test against the live site.

```bash
infrastructure/ci/e2e-backend.sh        # needs Docker; writes JUnit XML to reports/e2e
```

## CI quality gates

| Gate | Where | Fails when |
|---|---|---|
| Build and test | `checks.yml` | `mvn test`, `tsc`, ESLint, Vitest or `next build` fails |
| Tests really ran | `quality.yml` (`verify_reports.py`) | Fewer than 100 backend or 150 frontend tests, any skipped, or a key suite missing |
| Coverage | `quality.yml` (`coverage_gate.py`) | Backend line coverage under 80 %, frontend under 50 % |
| Submodule pin | `quality.yml` | `frontend` is not pinned, differs from the pin, or the commit is unpublished |
| Payment lifecycle | `e2e.yml` | Fewer than 14 tests run, more than 1 skipped, or any failure |
| Static analysis, secrets, dependencies, images | `security.yml`, `publish-images.yml` | CodeQL cannot complete, gitleaks finds a secret, or Trivy finds a fixable HIGH or CRITICAL issue |

Reports are uploaded for 30 days as `backend-junit-and-jacoco`, `frontend-junit-and-coverage` and `e2e-junit-and-backend-log`, and JUnit results appear as pull-request checks. `master` is not branch-protected, so these gates warn but do not block a direct push; see [docs/branch-protection.md](docs/branch-protection.md).

## Jenkins

The root [`Jenkinsfile`](Jenkinsfile) defines a 13-stage pipeline on an agent labelled `payflow-agent`: separate backend unit and integration stages (Testcontainers), frontend checks, an isolated end-to-end stack, repository hygiene, gitleaks, a dependency scan and a coverage gate (40 % backend and 50 % frontend; below that the build is `UNSTABLE`). It never deploys, and its optional Visa sandbox smoke stage is off by default. The only Jenkins evidence in this repository is a screenshot of a five-stage validation job that is **not** this Jenkinsfile, so no Jenkins test result is claimed. See [JENKINS.md](JENKINS.md).

## Known gaps

- No browser end-to-end tests (Playwright or Cypress), no automated accessibility audit, no load or performance tests, no DAST.
- Frontend line coverage is modest (54.6 %); most page components are covered only indirectly.
- No Visa sandbox transaction is exercised by any automated suite.
- Coverage figures are line coverage; branch coverage is not gated.
