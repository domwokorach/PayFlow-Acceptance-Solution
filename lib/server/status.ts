import type { ServerConfig } from "./config";
import { failureReason, logEvent } from "./log";
import { upstreamHeaders } from "./upstream";
import { SERVICES, visaState, type ServiceId, type ServiceState, type ServiceStatus, type StatusReport } from "../status";

/**
 * Server-side service checks. Everything here is a GET: no payment, merchant or ledger state can change. Credentials, the API
 * origin and raw upstream responses stay on the server; the browser receives only a state, a generic sentence and a timing.
 */
type Probe = { kind: "ok" | "http" | "timeout" | "unreachable"; status: number; ms: number; body: unknown };

async function probe(url: string, headers: Headers, timeoutMs: number): Promise<Probe> {
  const started = Date.now();
  try {
    const r = await fetch(url, { headers, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(timeoutMs) });
    const body = await r.json().catch(() => null);
    return { kind: r.ok ? "ok" : "http", status: r.status, ms: Date.now() - started, body };
  } catch (e) {
    return { kind: failureReason(e) === "timeout" ? "timeout" : "unreachable", status: 0, ms: Date.now() - started, body: null };
  }
}

/** Generic wording for a probe that did not succeed; never echoes upstream content. */
function why(p: Probe, timeoutMs: number): string {
  if (p.kind === "timeout") return `No response within ${Math.round(timeoutMs / 1000)}s. Free hosting can take up to a minute to wake.`;
  if (p.kind === "unreachable") return "Cannot be reached.";
  if (p.status === 401) return "Rejected the dashboard's credentials.";
  if (p.status === 403) return "Credentials are valid but not permitted to read this.";
  if (p.status >= 500) return "Returned a server error.";
  return `Unexpected response (HTTP ${p.status}).`;
}

export async function checkServices(config: ServerConfig): Promise<StatusReport> {
  const checkedAt = new Date().toISOString();
  const make = (id: ServiceId, state: ServiceState, detail: string, responseMs: number | null = null): ServiceStatus =>
    ({ id, ...SERVICES[id], state, detail, responseMs, checkedAt });
  const readBudget = Math.min(config.timeoutMs, 15_000); // the backend has already answered once, so reads get a shorter budget
  const out: ServiceStatus[] = [make("dashboard", "available", "Serving this page.")];

  // 1. Backend liveness. The public health endpoint takes no credentials, so none are sent.
  const health = await probe(`${config.apiOrigin}/actuator/health`, new Headers({ Accept: "application/json", "User-Agent": "payflow-web-proxy" }), config.timeoutMs);
  const up = health.kind === "ok" && (health.body as { status?: string } | null)?.status === "UP";
  if (!up) {
    logEvent("warn", { event: "status_backend_down", route: "status", status: health.status, reason: health.kind });
    const reason = health.kind === "http" ? "Reports itself unhealthy." : why(health, config.timeoutMs);
    const skipped = "Not checked: the backend is unavailable.";
    out.push(make("backend", "unavailable", reason, health.ms), make("api", "unavailable", skipped), make("database", "unknown", skipped),
      make("visa", "unknown", skipped), make("merchants", "unknown", skipped), make("reconciliation", "unknown", skipped));
    return { checkedAt, services: out };
  }
  out.push(make("backend", "available", "Health check passed.", health.ms));

  // 2. Authenticated reads with the server-held key (the read-only viewer key for the demo account). Run together: they are independent.
  const headers = upstreamHeaders(config, "application/json");
  // The backend accepts days of 7, 30 or 0 only; any other value is a 400, which would read as the API being down.
  const read = (path: string) => probe(`${config.apiOrigin}/api/v1/${path}`, headers, readBudget);
  const [summary, merchants, recon] = await Promise.all([read("dashboard/summary?days=7"), read("merchants"), read("reconciliation")]);
  for (const [name, p] of [["summary", summary], ["merchants", merchants], ["reconciliation", recon]] as const)
    if (p.kind !== "ok") logEvent("warn", { event: "status_read_failed", route: `status:${name}`, status: p.status, reason: p.kind });

  out.push(summary.kind === "ok" ? make("api", "available", "Authenticated read succeeded.", summary.ms) : make("api", "unavailable", why(summary, readBudget), summary.ms));

  // The database is verified by a real database-backed read, never inferred from the process being up.
  out.push(summary.kind === "ok" ? make("database", "available", "A database-backed read succeeded.", summary.ms)
    : summary.status >= 500 ? make("database", "degraded", "The backend is up but a database-backed read failed.", summary.ms)
    : make("database", "unknown", "Not verified: the authenticated read did not complete.", summary.ms));

  const providers = (summary.body as { providers?: { name: string; health: string }[] } | null)?.providers;
  if (summary.kind !== "ok") out.push(make("visa", "unknown", "Not checked: the payment API read failed."));
  else { const v = visaState(providers?.find((p) => p.name === "VISA_SANDBOX")?.health); out.push(make("visa", v.state, v.detail)); }

  out.push(merchants.kind === "ok" && Array.isArray(merchants.body) ? make("merchants", "available", "Merchant profiles were read.", merchants.ms)
    : make("merchants", "unavailable", merchants.kind === "ok" ? "Returned an unexpected response." : why(merchants, readBudget), merchants.ms));

  if (recon.kind !== "ok") out.push(make("reconciliation", "unavailable", why(recon, readBudget), recon.ms));
  else {
    const bad = (recon.body as { unbalancedJournals?: number } | null)?.unbalancedJournals;
    out.push(bad === 0 ? make("reconciliation", "available", "Ledger journals are balanced.", recon.ms)
      : typeof bad === "number" ? make("reconciliation", "degraded", `${bad} unbalanced ledger journal${bad === 1 ? "" : "s"} found.`, recon.ms)
      : make("reconciliation", "unknown", "The report was not in the expected shape.", recon.ms));
  }
  return { checkedAt, services: out };
}
