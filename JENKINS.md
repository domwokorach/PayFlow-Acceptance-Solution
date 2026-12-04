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
