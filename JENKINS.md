# Jenkins CI

The root [`Jenkinsfile`](./Jenkinsfile) builds and tests the dashboard and API, validates both Compose files, and runs an end-to-end flow against a disposable PostgreSQL database. It does not deploy the application.

## Agent requirements

Configure a Jenkins agent with label `payflow-agent` and:

- JDK 21, Maven, Node.js 24 with npm 10+, Python 3 and `curl`.
- Docker CLI with the Compose v2 plugin, connected to a working Docker daemon. An isolated Docker-in-Docker daemon is preferred; do not point a shared Jenkins agent at a developer's Docker Desktop.
- `gitleaks` and `trivy`, used by the security stages.
- Jenkins Pipeline, JUnit, Workspace Cleanup, AnsiColor and Credentials Binding plugins.

Create a Pipeline job from SCM and use the repository root `Jenkinsfile`. The checkout stage initialises the declared
`frontend` submodule before validating required files. The pipeline preflight checks the daemon, Compose plugin, root
Compose configuration and isolated E2E Compose configuration before building. If your SCM is private, configure
credentials that can read both the root repository and the submodule URL.

## Pipeline stages

1. Checkout and verify required project files.
2. Verify Java, Maven, Node, Docker and Compose.
3. Package and test the Spring Boot backend, including Testcontainers integration tests.
4. Install, type-check, lint, test and build the Next.js frontend.
5. Start `infrastructure/ci/docker-compose.e2e.yml`, check the API and dashboard health endpoints, and exercise payment/API authentication flows.
6. Run repository hygiene, secret scanning and dependency checks; publish test and coverage reports.

The E2E stack uses a separate Compose project and a temporary PostgreSQL filesystem. Its cleanup does not target the developer's `postgres_data` volume or application transactions.

`RUN_SANDBOX_SMOKE` is opt-in and defaults to false. Only enable it with Visa sandbox credentials stored as Jenkins Secret Text credentials named `payflow-visa-merchant-id`, `payflow-visa-key-id` and `payflow-visa-shared-secret`. Never put those credentials in the dashboard environment or source control.

## Troubleshooting

- **Docker daemon unavailable:** On a Mac, start Docker Desktop with `open -a Docker`; wait until it reports the engine is running, then verify with `docker info`. In Jenkins, verify the agent's configured isolated `DOCKER_HOST` and TLS credentials.
- **Compose config fails:** Check the Compose plugin version and the Jenkinsfile's masked, test-only `PAYFLOW_DEMO_API_KEY` environment value. No production key is required by CI.
- **Node engine error:** The dashboard requires Node 24; align the Jenkins agent image with `frontend/.nvmrc`.
- **E2E health check timeout:** Review the E2E stage's stack log artifact. The script requires the backend `/actuator/health` and frontend `/api/health` endpoints to return success before testing.

## Stage reference

Declarative pipeline on agent label `payflow-agent`. It does not deploy anything.

| # | Stage | What it does |
|---|---|---|
| 1 | Checkout | Clean workspace, `checkout scm`, verify `backend/pom.xml`, `frontend/package.json`, `frontend/package-lock.json` and `infrastructure/ci/e2e.sh` exist |
| 2 | Tooling and Docker preflight | Requires Java 21 and Node 24; validates the Docker daemon and both Compose configurations |
| 3 | Backend Build | `mvn validate dependency:resolve`, then `clean package -DskipTests` |
| 4 | Backend Unit Tests | `mvn test -Dtest='!*IntegrationTest'`; JUnit publish; `verify_reports.py` requires at least 40 tests and named classes |
| 5 | Backend Integration Tests | `*IntegrationTest` with Testcontainers PostgreSQL 17 (Visa gateway mocked); at least 30 tests |
| 6 | Frontend Install | `npm ci` |
| 7 | Frontend Quality Checks | `typecheck`, `lint:eslint`, `test:ci`; JUnit; at least 80 tests and named suites |
| 8 | Frontend Production Build | `npm run build` |
| 9 | End-to-End (isolated stack) | `RUN_E2E` (default true). `infrastructure/ci/e2e.sh` starts the disposable stack, checks health, runs `e2e_payment_flow.py`, tears down only that stack. Simulator only |
| 10 | Security Checks | `repo-hygiene.sh`; gitleaks on history and on reports and logs; dependency scan (fixable HIGH or CRITICAL is `UNSTABLE`; scan failure is `FAILURE`) |
| 11 | Visa Sandbox Smoke (optional) | `RUN_SANDBOX_SMOKE` (default false). Two real sandbox calls using Jenkins credentials |
| 12 | Coverage and Reports | JaCoCo report; `coverage_gate.py` with thresholds 40 % (backend) and 50 % (frontend), below which the build is `UNSTABLE`; archives the jar and reports |
| 13 | Build Result | Summary |

**Result policy.** `SUCCESS`: every required stage passed and the reports prove the essential tests ran. `UNSTABLE`: passed, but a gate was missed. `FAILURE`: a build, test, security or verification step failed, or required tests did not run. Reports are always archived; the workspace is cleaned afterwards.

## Evidence

<p align="center">
  <picture>
    <source srcset="docs/images/jenkins-ci-cd-pipeline.webp" type="image/webp">
    <img src="docs/images/jenkins-ci-cd-pipeline.png" alt="Jenkins Stages view: PayFlow-CI-CD build #1 succeeded in 7.8 seconds across Initialisation, Pipeline Validation, CI/CD Readiness, Complete and Post Actions" width="100%">
  </picture>
</p>

The screenshot shows pipeline `PayFlow-CI-CD`, build #1, successful in 7.8 s, with five stages (Initialisation, Pipeline Validation, CI/CD Readiness, Complete, Post Actions). Those five stages are a lightweight validation job. They are **not** the stages of the `Jenkinsfile` above, and the job definition behind the screenshot is not in the repository. It does not demonstrate tests, scans, Docker builds or deployments, and none is claimed. The GitHub Actions workflows are the evidence for those; see [TESTING.md](TESTING.md) and the [README](README.md#cicd-and-devsecops).

Further troubleshooting: [docs/troubleshooting.md](docs/troubleshooting.md#ci-and-jenkins).
