import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfigError, loadConfig, resetConfigForTests } from "../lib/server/config";
import { resetLoginLimitForTests } from "../lib/server/login-limit";
import { createSession, verifySession } from "../lib/server/session";
import { GET as proxyGet, PATCH as proxyPatch, POST as proxyPost } from "../app/api/[...path]/route";
import { GET as streamGet } from "../app/api/events/stream/route";
import { GET as demoGet } from "../app/api/auth/demo/route";
import { POST as loginPost } from "../app/api/auth/login/route";

const API_KEY = "operator-key-".padEnd(40, "z"), VIEWER_KEY = "viewer-key-".padEnd(40, "v"), SECRET = "session-secret-".padEnd(40, "q");
const PASSWORD = "a-strong-passphrase", DEMO_PASSWORD = "demo-passphrase";
const BASE = { VERCEL: "1", PAYFLOW_API_ORIGIN: "https://api.payflow.example", PAYFLOW_DEMO_API_KEY: API_KEY, PAYFLOW_DASHBOARD_PASSWORD: PASSWORD, PAYFLOW_SESSION_SECRET: SECRET };
const DEMO = { PAYFLOW_DEMO_PASSWORD: DEMO_PASSWORD, PAYFLOW_DEMO_VIEWER_API_KEY: VIEWER_KEY };
const ID = "3f2b8c1e-8d4a-4a53-9b0e-2f7d1c6a9e11", COOKIE = "__Host-payflow_session";

const setEnv = (env: Record<string, string>) => {
  for (const k of [...Object.keys(BASE), ...Object.keys(DEMO), "PAYFLOW_DEMO_USER"]) vi.stubEnv(k, "");
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  resetConfigForTests();
};
const req = (path: string, init: RequestInit & { cookie?: string } = {}) => {
  const { cookie, headers, ...rest } = init;
  return new NextRequest(`https://app.example${path}`, { ...rest, headers: { host: "app.example", ...(cookie ? { cookie } : {}), ...(headers as Record<string, string>) } } as ConstructorParameters<typeof NextRequest>[1]);
};
const ctx = (p: string) => ({ params: Promise.resolve({ path: p.split("/") }) });
const demoCookie = async () => `${COOKIE}=${await createSession(SECRET, "operator", 600, Date.now(), "demo")}`;
const operatorCookie = async () => `${COOKIE}=${await createSession(SECRET, "operator", 600)}`;
const login = (username: string, password: string) => loginPost(req("/api/auth/login", { method: "POST", headers: { origin: "https://app.example", "content-type": "application/json" }, body: JSON.stringify({ username, password }) }));
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock); fetchMock.mockReset(); resetLoginLimitForTests();
  for (const m of ["info", "warn", "error"] as const) vi.spyOn(console, m).mockImplementation(() => {});
  setEnv({ ...BASE, ...DEMO });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); resetConfigForTests(); });

describe("demo configuration", () => {
  const problems = (env: Record<string, string>) => { try { loadConfig(env); return []; } catch (e) { return (e as ConfigError).problems; } };
  it("is off unless configured", () => { expect(loadConfig(BASE).demo).toBeNull(); });
  it("needs both the password and its own viewer key", () => {
    expect(problems({ ...BASE, PAYFLOW_DEMO_PASSWORD: DEMO_PASSWORD }).join()).toContain("PAYFLOW_DEMO_VIEWER_API_KEY is required");
    expect(problems({ ...BASE, PAYFLOW_DEMO_VIEWER_API_KEY: VIEWER_KEY }).join()).toContain("PAYFLOW_DEMO_PASSWORD is required");
  });
  it("refuses to share credentials or keys with the operator", () => {
    expect(problems({ ...BASE, ...DEMO, PAYFLOW_DEMO_VIEWER_API_KEY: API_KEY }).join()).toContain("must differ from PAYFLOW_DEMO_API_KEY");
    expect(problems({ ...BASE, ...DEMO, PAYFLOW_DEMO_PASSWORD: PASSWORD }).join()).toContain("must differ from the dashboard password");
  });
  it("loads with operator as the default username, and no longer defaults to demo", () => {
    expect(loadConfig({ ...BASE, ...DEMO }).demo).toEqual({ username: "operator", password: DEMO_PASSWORD, apiKey: VIEWER_KEY });
    expect(loadConfig({ ...BASE, ...DEMO, PAYFLOW_DASHBOARD_USER: "ops-admin" }).demo?.username).toBe("operator");
  });
});

describe("demo login", () => {
  it("issues a demo-role session for the demo pair", async () => {
    const r = await login("operator", DEMO_PASSWORD);
    expect(r.status).toBe(200);
    const token = /__Host-payflow_session=([^;]+)/.exec(r.headers.get("set-cookie") ?? "")![1];
    expect(await verifySession(SECRET, token)).toMatchObject({ sub: "operator", role: "demo" });
  });
  it("still issues a role-less operator session for the operator pair", async () => {
    const r = await login("operator", PASSWORD);
    const token = /__Host-payflow_session=([^;]+)/.exec(r.headers.get("set-cookie") ?? "")![1];
    expect((await verifySession(SECRET, token))?.role).toBeUndefined();
  });
  it("does not mix the two pairs", async () => {
    // The displayed demo username equals the operator's, so the password alone decides which session is issued.
    expect((await login("operator", "wrong-passphrase")).status).toBe(401);
    expect((await login("demo", DEMO_PASSWORD)).status).toBe(401);
    expect((await login("demo", PASSWORD)).status).toBe(401);
  });
  it("never grants operator access for the shared username with the demo password", async () => {
    const token = /__Host-payflow_session=([^;]+)/.exec((await login("operator", DEMO_PASSWORD)).headers.get("set-cookie") ?? "")![1];
    expect((await verifySession(SECRET, token))?.role).toBe("demo");
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));
    const r = await proxyPost(req("/api/payments", { method: "POST", cookie: `${COOKIE}=${token}`, headers: { origin: "https://app.example", "content-type": "application/json" }, body: "{}" }), ctx("payments"));
    expect(r.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("keeps the previous demo username out", async () => {
    expect((await login("demo", DEMO_PASSWORD)).status).toBe(401);
  });
  it("accepts no demo login when no demo account is configured", async () => {
    setEnv(BASE);
    expect((await login("demo", DEMO_PASSWORD)).status).toBe(401);
    expect((await login("\0", "\0")).status).toBe(401);
  });
});

describe("demo session is read-only and isolated", () => {
  it("reads with the viewer key, never the operator key", async () => {
    fetchMock.mockResolvedValue(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }));
    expect((await proxyGet(req("/api/payments", { cookie: await demoCookie() }), ctx("payments"))).status).toBe(200);
    expect((fetchMock.mock.calls[0][1].headers as Headers).get("x-api-key")).toBe(VIEWER_KEY);
  });
  it("refuses every mutation before the backend is called", async () => {
    const c = await demoCookie(), init = { cookie: c, headers: { origin: "https://app.example", "content-type": "application/json" }, body: "{}" };
    for (const [fn, method, p] of [[proxyPost, "POST", "payments"], [proxyPost, "POST", `payments/${ID}/refunds`], [proxyPatch, "PATCH", "merchants/m1"]] as const) {
      const r = await fn(req(`/api/${p}`, { ...init, method: method ?? "POST" }), ctx(p));
      expect(r.status, p).toBe(403);
      expect(await r.json()).toEqual({ error: "The demo account is read-only", code: "permission" });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("streams events with the viewer key", async () => {
    fetchMock.mockResolvedValue(new Response("data: x\n\n", { status: 200 }));
    await streamGet(req("/api/events/stream", { cookie: await demoCookie() }));
    expect((fetchMock.mock.calls[0][1].headers as Headers).get("x-api-key")).toBe(VIEWER_KEY);
  });
  it("rejects a demo cookie once the demo account is switched off", async () => {
    const c = await demoCookie();
    setEnv(BASE);
    expect((await proxyGet(req("/api/payments", { cookie: c }), ctx("payments"))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("leaves operator sessions unchanged", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 201, headers: { "content-type": "application/json" } }));
    const r = await proxyPost(req("/api/payments", { method: "POST", cookie: await operatorCookie(), headers: { origin: "https://app.example", "content-type": "application/json" }, body: "{}" }), ctx("payments"));
    expect(r.status).toBe(201);
    expect((fetchMock.mock.calls[0][1].headers as Headers).get("x-api-key")).toBe(API_KEY);
  });
});

describe("upstream credential failures are told apart", () => {
  const get = async (cookie: string) => proxyGet(req("/api/payments", { cookie }), ctx("payments"));
  const headerKey = () => (fetchMock.mock.calls[0][1].headers as Headers).get("x-api-key");

  it("reports a rejected operator key as an authentication failure (502, never a sign-out 401)", async () => {
    fetchMock.mockResolvedValue(new Response('{"error":"Unauthorized"}', { status: 401 }));
    const r = await get(await operatorCookie());
    expect(r.status).toBe(502);
    expect(await r.json()).toEqual({ error: "Payment API rejected the dashboard's service credentials (authentication failed).", code: "upstream_auth" });
    expect(headerKey()).toBe(API_KEY);
  });
  it("reports a rejected demo viewer key as a demo authentication failure, still using only the viewer key", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    const r = await get(await demoCookie());
    expect(r.status).toBe(502);
    expect(await r.json()).toMatchObject({ code: "upstream_auth", error: expect.stringContaining("demo account") });
    expect(headerKey()).toBe(VIEWER_KEY);
  });
  it("reports an upstream 403 as a permission error, not an authentication or offline error", async () => {
    fetchMock.mockResolvedValue(new Response('{"error":"This API key is read-only"}', { status: 403 }));
    const r = await get(await operatorCookie());
    expect(r.status).toBe(403);
    expect((await r.json()).code).toBe("permission");
  });
  it("keeps timeouts, unreachable hosts and 5xx distinct", async () => {
    const c = await operatorCookie();
    fetchMock.mockRejectedValueOnce(new DOMException("t", "TimeoutError"));
    expect(await (await get(c)).json()).toMatchObject({ code: "timeout" });
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect(await (await get(c)).json()).toMatchObject({ code: "unreachable" });
    fetchMock.mockResolvedValueOnce(new Response("boom", { status: 503 }));
    expect(await (await get(c)).json()).toEqual({ error: "Payment API error", code: "upstream_error" });
  });
  it("never puts a key or a variable name in the browser-visible message", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    for (const c of [await operatorCookie(), await demoCookie()]) {
      const text = await (await get(c)).text();
      expect(text).not.toContain(API_KEY); expect(text).not.toContain(VIEWER_KEY); expect(text).not.toMatch(/PAYFLOW_/);
    }
  });
});

describe("failureKind", () => {
  it("maps proxy codes to a kind for the banner", async () => {
    const { ApiRequestError, failureKind } = await import("../lib/api");
    expect(failureKind(new ApiRequestError("x", 502, {}, "upstream_auth"))).toBe("auth");
    expect(failureKind(new ApiRequestError("x", 403, {}, "permission"))).toBe("permission");
    expect(failureKind(new ApiRequestError("x", 504, {}, "timeout"))).toBe("network");
    expect(failureKind(new ApiRequestError("x", 502, {}, "unreachable"))).toBe("network");
    expect(failureKind(new ApiRequestError("x", 0))).toBe("network");
    expect(failureKind(new ApiRequestError("x", 502, {}, "upstream_error"))).toBe("server");
  });
});

describe("demo credentials endpoint", () => {
  it("returns only the demo pair", async () => {
    const r = await demoGet();
    expect(await r.json()).toEqual({ username: "operator", password: DEMO_PASSWORD });
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
  it("is 404 when there is no demo account, or the configuration is invalid", async () => {
    setEnv(BASE); expect((await demoGet()).status).toBe(404);
    setEnv({ ...BASE, PAYFLOW_DEMO_PASSWORD: DEMO_PASSWORD }); expect((await demoGet()).status).toBe(404);
  });
});
