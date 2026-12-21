# Security Policy

PayFlow is a **sandbox portfolio project**. It is intended for local development, demonstration and review. It is not production-ready, must not be used with real payment data, and holds **no PCI DSS, SOC 2, ISO 27001, GDPR or Visa certification**. This page lists the controls that exist in the repository, the protections that do not, and how to report a problem. Controls are described as implemented only where the source or a CI run shows them. Architecture context: [ARCHITECTURE.md](ARCHITECTURE.md).

## Reporting a vulnerability

Please report privately. Do not open a public issue, pull request or discussion that describes an unpatched vulnerability.

- Use GitHub's private vulnerability reporting: open the repository's **Security** tab, choose **Report a vulnerability**, and fill in the form. Only the maintainer can see the report.
- If that is unavailable to you, contact the repository owner, Dominic Wokorach ([@domwokorach](https://github.com/domwokorach)), through the GitHub profile and ask for a private channel before sharing details.
- Include the affected component, reproduction steps, impact and any suggested fix. Do not include real card data or real credentials.

This is a single-maintainer project with no service-level agreement. Reports are handled on a best-effort basis.

**Responsible disclosure.** Allow reasonable time to investigate and fix before any public disclosure. Test only against your own local sandbox: do not attack the hosted demo, and do not access, modify or destroy anyone else's data. Good-faith research that follows this policy will not be treated as hostile.

## Supported versions

| Version | Supported |
|---|---|
| `master` (no tagged releases yet) | Sandbox and local development only |

## Authentication and authorisation

| Layer | Control | Source |
|---|---|---|
| Dashboard sign-in | One operator account and an optional public read-only demo account. Constant-time comparison; generic failure message. | `frontend/app/api/auth/login/route.ts` |
| Session management | HMAC-SHA-256 signed token, 8-hour lifetime, `HttpOnly`, `SameSite=Lax`; `Secure` and `__Host-` prefix in public mode. Changing `PAYFLOW_SESSION_SECRET` signs everyone out. | `frontend/lib/server/session.ts` |
| Page and route gating | Pages redirect to `/login`; API routes need a session; invalid configuration fails closed with 503. | `frontend/proxy.ts`, `lib/server/auth.ts` |
| API authentication | Per-merchant API key in `X-Api-Key` (or `Authorization: Bearer`). Keys are stored as SHA-256 digests only, are revocable, and must be at least 16 characters (32 in strong-key mode, enabled on the hosted API). | `backend/.../security/` |
| Authorisation | Read-only keys lack the `SCOPE_WRITE` authority, so the API refuses every non-GET request for them with 403, and unmatched routes are denied. The proxy also refuses non-GET requests from demo sessions. | `SecurityConfig.java`, `policy.ts` |
| Merchant isolation | The server-held key binds every request to one merchant; every query includes the merchant id. HTTP-level tests cover payments, refunds, listings, profiles, dashboard totals and the event stream. | `MerchantContext`, `MerchantIsolationIntegrationTest` |

## Read-only demo restrictions

The public demo account exists so reviewers can explore without risk. Its restrictions are enforced at three layers: the sign-in maps it to a viewer key, the proxy refuses non-GET requests, and the API refuses writes for that key. The key is registered for a merchant holding **synthetic data only**, and the demo password is public by design (a throwaway value that differs from the operator password and the session secret). The isolated E2E workflow verifies that create, capture, refund, reconcile, edit and delete all return 403 and leave the data unchanged. The live site is never used for that test.

## Credential and secret management

- Real values live only in the hosting providers' secret stores (Vercel, Render, GitHub Actions secrets) and in git-ignored local `.env` files. Only [`.env.example`](.env.example), containing placeholders, is committed.
- API keys, the session secret and Visa credentials are server-side only. No variable is prefixed `NEXT_PUBLIC_`; upstream headers are rebuilt from scratch so no browser header reaches the API.
- Visa sandbox credentials are set on the API host only and are never present in the frontend build context or in CI.
- `local-only-change-me` is a documented localhost placeholder. Never use it elsewhere; rotate any key that has been exposed.
- `repo-hygiene.sh` fails the build if an environment file is tracked or not ignored.
- Hosted mode refuses weak or missing values rather than falling back to defaults.

## API and payment security

- Request validation with structured field errors; amounts are integer minor units with an upper bound; the sandbox accepts GBP only.
- Every payment write requires an `Idempotency-Key`; reuse with a different body returns 409. Unknown provider outcomes are never blindly retried.
- The proxy enforces a route allowlist, same-origin checks on mutations and login, a 16 KiB body limit, a 512-character query limit, and hides upstream 5xx bodies.
- No card data is accepted, stored or logged. The Visa sandbox path sends a fixed published test-card fixture.
- Proxy logs contain fixed, non-sensitive fields only: route template, method, status and duration.
- Actuator exposes health and info; health details are hidden.

## Automated security controls

| Control | Tool | Gate |
|---|---|---|
| Static analysis | CodeQL `security-extended` (Java, JavaScript/TypeScript) | Analysis must complete; alerts are triaged in the Security tab |
| Secret scanning | gitleaks over full history; GitHub secret scanning with push protection (enabled) | Any finding fails the job |
| Dependency scanning | Trivy on `pom.xml` and lockfiles; GitHub dependency review on pull requests | Fixable HIGH or CRITICAL fails |
| Container scanning | Trivy on the backend and frontend images, before any publish | Fixable HIGH or CRITICAL fails and blocks publishing |
| Dependency updates | Dependabot version updates (Maven, npm, Docker, Compose, Actions); pull requests only | Nothing auto-merges. Dependabot security updates are not enabled |
| Production monitoring | Scheduled, GET-only health checks | Fails if the live site is down or misconfigured |

Workflows: [`security.yml`](.github/workflows/security.yml), [`publish-images.yml`](.github/workflows/publish-images.yml), [`production-health.yml`](.github/workflows/production-health.yml). Results are recorded in the [README](README.md#cicd-and-devsecops).

**Open finding.** CodeQL reports one alert, `java/spring-disabled-csrf-protection` in `SecurityConfig.java`. CSRF protection is disabled because the API is stateless, authenticates with a header key and sets no cookies, so no ambient credential exists for a cross-site request to use. That is a design argument, not a fix; the alert is **not dismissed** and awaits the owner's triage.

**History findings.** gitleaks reported 41 findings in history, all false positives of two kinds (the documented localhost placeholder in examples, and a random unused Spring default password in surefire reports that an earlier commit tracked by mistake). Two narrow rules in [`.gitleaks.toml`](.gitleaks.toml) cover them; any other finding still fails. Build output is no longer tracked.

These tools reduce risk. They are not an audit or a certification.

## Not implemented

- OAuth2/OIDC, multiple user accounts, role-based access control and per-user audit identity.
- Backend rate limiting. The dashboard login limiter (5 failures per 15 minutes per address) is per server instance and only a brake; a platform firewall rule is advised.
- HTTP security headers set by the application (CSP, `X-Frame-Options`). The hosting platform adds `Strict-Transport-Security`, which the health workflow checks; nothing else is verified.
- Managed key storage (KMS), automatic key rotation, and an audit trail of dashboard sign-ins.
- Network-level restriction of the API to the dashboard; WAF or DDoS tuning.
- Actions pinned to commit SHAs (they use major-version tags); DAST; penetration testing; an external security review; a threat model.
- Branch protection on `master` (documented in [docs/branch-protection.md](docs/branch-protection.md), not applied).
- `/actuator/prometheus` is unauthenticated when exposed; it is not exposed by default and the backend should not be published openly.

## Sandbox limitations

Payments are simulated or sent to the Visa Acceptance **test** host with test credentials. The development database password, default key and optional synthetic seed data are for localhost only. Do not use real card numbers, CVV values or personal data anywhere in this project, including issue reports, logs and screenshots.
