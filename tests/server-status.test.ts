import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as statusGet, resetStatusShareForTests } from "../app/api/status/route";
import { resetConfigForTests } from "../lib/server/config";
import { createSession } from "../lib/server/session";
import type { ServiceId, StatusReport } from "../lib/status";

const API_KEY = "backend-key-".padEnd(40, "z"), VIEWER_KEY = "viewer-key-".padEnd(40, "v"), SECRET = "session-secret-".padEnd(40, "q"), PASSWORD = "a-strong-passphrase", DEMO_PASSWORD = "demo-passphrase";
const ENV = { VERCEL: "1", PAYFLOW_API_ORIGIN: "https://api.payflow.example", PAYFLOW_DEMO_API_KEY: API_KEY, PAYFLOW_DASHBOARD_PASSWORD: PASSWORD, PAYFLOW_SESSION_SECRET: SECRET, PAYFLOW_DEMO_PASSWORD: DEMO_PASSWORD, PAYFLOW_DEMO_VIEWER_API_KEY: VIEWER_KEY };
const COOKIE = "__Host-payflow_session";
const fetchMock = vi.fn();

const get = async (role: "operator" | "demo" | null = "operator") => {
  const cookie = role ? `${COOKIE}=${await createSession(SECRET, "operator", 600, Date.now(), role === "demo" ? "demo" : undefined)}` : "";
  return statusGet(new NextRequest("https://app.example/api/status", { headers: { host: "app.example", ...(cookie ? { cookie } : {}) } }));
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const summary = (health = "HEALTHY") => ({ providers: [{ name: "SIMULATED", health: "HEALTHY" }, { name: "VISA_SANDBOX", health }] });
type Routes = Partial<Record<"health" | "summary" | "merchants" | "recon", () => Response | Promise<Response>>>;
function backend(r: Routes = {}) {
  fetchMock.mockImplementation(async (url: string) => {
    const u = String(url);
    if (u.endsWith("/actuator/health")) return (r.health ?? (() => json({ status: "UP" })))();
    if (u.includes("/dashboard/summary")) return (r.summary ?? (() => json(summary())))();
    if (u.endsWith("/merchants")) return (r.merchants ?? (() => json([{ id: "m1" }])))();
    if (u.endsWith("/reconciliation")) return (r.recon ?? (() => json({ unbalancedJournals: 0 })))();
    throw new Error(`unexpected ${u}`);
  });
}
const state = (rep: StatusReport, id: ServiceId) => rep.services.find((s) => s.id === id)!.state;

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock); fetchMock.mockReset(); resetStatusShareForTests();
  for (const m of ["info", "warn", "error"] as const) vi.spyOn(console, m).mockImplementation(() => undefined);
  for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
  resetConfigForTests();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); resetConfigForTests(); });

describe("GET /api/status", () => {
  it("requires a session and calls nothing upstream without one", async () => {
    expect((await get(null)).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports available only for services whose probe succeeded", async () => {
    backend();
    const rep = (await (await get()).json()) as StatusReport;
    for (const id of ["dashboard", "backend", "api", "database", "visa", "merchants", "reconciliation"] as const) expect(state(rep, id)).toBe("available");
    expect(rep.services.find((s) => s.id === "events")).toBeUndefined(); // only the browser can verify its own stream
    expect(rep.services.find((s) => s.id === "backend")!.responseMs).toBeTypeOf("number");
  });

  it("asks the backend for a summary window it accepts (7, 30 or 0 days), as a real backend answers 400 to anything else", async () => {
    backend();
    await get();
    const url = String(fetchMock.mock.calls.map(([u]) => u).find((u) => String(u).includes("/dashboard/summary")));
    expect(["7", "30", "0"]).toContain(new URL(url).searchParams.get("days"));
  });

  it("makes only GET requests, sends no key to the public health endpoint and never forwards browser credentials", async () => {
    backend();
    await get();
    for (const [url, init] of fetchMock.mock.calls) {
      expect((init.method ?? "GET").toUpperCase()).toBe("GET");
      const h = init.headers as Headers;
      if (String(url).endsWith("/actuator/health")) expect(h.get("x-api-key")).toBeNull();
      else expect(h.get("x-api-key")).toBe(API_KEY);
      expect(h.get("cookie")).toBeNull();
    }
  });

  it("uses the read-only viewer key for the demo account", async () => {
    backend();
    await get("demo");
    const keys = fetchMock.mock.calls.filter(([u]) => String(u).includes("/api/v1/")).map(([, i]) => (i.headers as Headers).get("x-api-key"));
    expect(keys.length).toBe(3);
    expect(new Set(keys)).toEqual(new Set([VIEWER_KEY]));
  });

  it("marks the backend unavailable on timeout, skips the reads and claims nothing about the rest", async () => {
    backend({ health: () => { throw new DOMException("t", "TimeoutError"); } });
    const rep = (await (await get()).json()) as StatusReport;
    expect(state(rep, "backend")).toBe("unavailable");
    expect(state(rep, "api")).toBe("unavailable");
    for (const id of ["database", "visa", "merchants", "reconciliation"] as const) expect(state(rep, id)).toBe("unknown");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(rep.services.find((s) => s.id === "backend")!.detail).toMatch(/wake/);
  });

  it("treats an unhealthy actuator response as unavailable, not available", async () => {
    backend({ health: () => json({ status: "DOWN" }, 503) });
    expect(state((await (await get()).json()) as StatusReport, "backend")).toBe("unavailable");
    backend({ health: () => json({ status: "OUT_OF_SERVICE" }) }); // 200 but not UP
    resetStatusShareForTests();
    expect(state((await (await get()).json()) as StatusReport, "backend")).toBe("unavailable");
  });

  it("reports rejected credentials as an unavailable API and an unverified database", async () => {
    backend({ summary: () => json({}, 401), merchants: () => json({}, 401), recon: () => json({}, 401) });
    const rep = (await (await get()).json()) as StatusReport;
    expect(state(rep, "backend")).toBe("available");
    expect(state(rep, "api")).toBe("unavailable");
    expect(rep.services.find((s) => s.id === "api")!.detail).toMatch(/credentials/);
    expect(state(rep, "database")).toBe("unknown");
    expect(state(rep, "visa")).toBe("unknown");
  });

  it("degrades the database when the backend is up but a database-backed read returns 5xx", async () => {
    backend({ summary: () => json({ error: "boom jdbc:postgresql://secret-host/db" }, 500) });
    const rep = (await (await get()).json()) as StatusReport;
    expect(state(rep, "database")).toBe("degraded");
    expect(JSON.stringify(rep)).not.toContain("secret-host");
  });

  it("maps Visa from the backend's provider health and reconciliation from the ledger report", async () => {
    backend({ summary: () => json(summary("NOT_CONFIGURED")), recon: () => json({ unbalancedJournals: 2 }) });
    const rep = (await (await get()).json()) as StatusReport;
    expect(state(rep, "visa")).toBe("not_configured");
    expect(state(rep, "reconciliation")).toBe("degraded");
    resetStatusShareForTests();
    backend({ summary: () => json(summary("IDLE")), merchants: () => json({ not: "an array" }) });
    const rep2 = (await (await get()).json()) as StatusReport;
    expect(state(rep2, "visa")).toBe("unknown");
    expect(state(rep2, "merchants")).toBe("unavailable");
  });

  it("never exposes the API origin, keys or secrets", async () => {
    backend();
    const text = JSON.stringify(await (await get()).json());
    for (const s of ["api.payflow.example", API_KEY, VIEWER_KEY, SECRET, PASSWORD, "https://"]) expect(text).not.toContain(s);
  });

  it("shares one set of probes between rapid refreshes", async () => {
    backend();
    await Promise.all([get(), get(), get()]);
    expect(fetchMock).toHaveBeenCalledTimes(4); // one health + three reads, not twelve
  });
});
