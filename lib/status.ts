/**
 * System status model shared by the server probes (lib/server/status.ts), the UI and the tests. Pure: no React, no I/O.
 * Rule that everything here enforces: "available" is only ever produced from a probe that actually succeeded.
 */
export type ServiceId = "dashboard" | "api" | "backend" | "database" | "visa" | "events" | "merchants" | "reconciliation";
export type ServiceState = "available" | "degraded" | "reconnecting" | "checking" | "unavailable" | "unknown" | "not_configured";

export interface ServiceStatus {
  id: ServiceId;
  name: string;
  description: string;
  state: ServiceState;
  /** Generic, human-readable result. Never a hostname, URL, key, version or upstream payload. */
  detail: string;
  /** Round-trip time of the probe that produced this state, or null when nothing was timed. */
  responseMs: number | null;
  /** ISO time of the check that produced this state, or null when never checked. */
  checkedAt: string | null;
  /** Epoch ms of the last check that found the service available. Added by the browser, which remembers it across polls. */
  lastOkAt?: number | null;
}
/** What `GET /api/status` returns. The event stream is not here: only the browser can verify its own connection. */
export interface StatusReport { checkedAt: string; services: ServiceStatus[] }

export const SERVICES: Record<ServiceId, { name: string; description: string }> = {
  dashboard: { name: "PayFlow Dashboard", description: "Next.js application on Vercel" },
  api: { name: "Payment REST API", description: "Authenticated read of payment data" },
  backend: { name: "Spring Boot Backend", description: "Application on Render" },
  database: { name: "Neon PostgreSQL", description: "Database behind the backend" },
  visa: { name: "Visa Acceptance Sandbox", description: "Card provider, sandbox only" },
  events: { name: "Real-time Events", description: "Server-Sent Events stream" },
  merchants: { name: "Merchant Services", description: "Merchant profiles" },
  reconciliation: { name: "Reconciliation Service", description: "Provider and ledger consistency" },
};
export const ORDER: ServiceId[] = ["dashboard", "api", "backend", "database", "visa", "events", "merchants", "reconciliation"];
/** If one of these is unavailable the product is down, not merely degraded. */
export const CORE: ServiceId[] = ["dashboard", "api", "backend", "database"];

export type Tone = "success" | "warning" | "info" | "error" | "neutral";
export const STATE_META: Record<ServiceState, { label: string; tone: Tone }> = {
  available: { label: "Available", tone: "success" },
  degraded: { label: "Degraded", tone: "warning" },
  reconnecting: { label: "Reconnecting", tone: "warning" },
  checking: { label: "Checking", tone: "info" },
  unavailable: { label: "Unavailable", tone: "error" },
  unknown: { label: "Unknown", tone: "neutral" },
  not_configured: { label: "Not configured", tone: "neutral" },
};

/** Provider health as the backend derives it from persisted operations (not a live probe of Visa). */
export function visaState(health: string | undefined): { state: ServiceState; detail: string } {
  switch (health) {
    case "HEALTHY": return { state: "available", detail: "Recent sandbox operations succeeded." };
    case "DEGRADED": return { state: "degraded", detail: "Recent sandbox operations have unknown or stale outcomes." };
    case "IDLE": return { state: "unknown", detail: "No recent sandbox traffic to verify. Not a live probe." };
    case "NOT_CONFIGURED": return { state: "not_configured", detail: "Sandbox credentials are not configured on the backend." };
    default: return { state: "unknown", detail: "The backend did not report provider health." };
  }
}

export type OverallState = "operational" | "degraded" | "outage" | "checking" | "unknown";
export const OVERALL_META: Record<OverallState, { label: string; tone: Tone }> = {
  operational: { label: "All systems operational", tone: "success" },
  degraded: { label: "Partially degraded", tone: "warning" },
  outage: { label: "System unavailable", tone: "error" },
  checking: { label: "Checking systems…", tone: "info" },
  unknown: { label: "Status unknown", tone: "neutral" },
};

/**
 * One verdict from the individual results. Green needs every core service verified available; services that cannot be
 * verified (unknown, not configured) never turn it green by themselves and never turn it red.
 */
export function deriveOverall(services: ServiceStatus[]): { state: OverallState; unverified: number } {
  const unverified = services.filter((s) => s.state === "unknown" || s.state === "not_configured").length;
  const by = new Map(services.map((s) => [s.id, s.state]));
  if (services.length === 0 || services.every((s) => s.state === "checking")) return { state: "checking", unverified };
  if (CORE.some((id) => by.get(id) === "unavailable")) return { state: "outage", unverified };
  if (services.some((s) => s.state === "unavailable" || s.state === "degraded" || s.state === "reconnecting") || CORE.some((id) => by.get(id) === "degraded")) return { state: "degraded", unverified };
  if (services.some((s) => s.state === "checking")) return { state: "checking", unverified };
  if (CORE.every((id) => by.get(id) === "available")) return { state: "operational", unverified };
  return { state: "unknown", unverified };
}
