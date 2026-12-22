import { describe, expect, it } from "vitest";
import { deriveOverall, ORDER, SERVICES, visaState, type ServiceId, type ServiceState, type ServiceStatus } from "../lib/status";

const mk = (over: Partial<Record<ServiceId, ServiceState>> = {}, base: ServiceState = "available"): ServiceStatus[] =>
  ORDER.map((id) => ({ id, ...SERVICES[id], state: over[id] ?? base, detail: "", responseMs: null, checkedAt: null }));

describe("deriveOverall", () => {
  it("is operational only when every core service was verified available", () => {
    expect(deriveOverall(mk()).state).toBe("operational");
    expect(deriveOverall(mk({ database: "unknown" })).state).toBe("unknown"); // never green on an unverified core service
  });
  it("is checking before any verdict, and never operational while something is still checking", () => {
    expect(deriveOverall(mk({}, "checking")).state).toBe("checking");
    expect(deriveOverall([]).state).toBe("checking");
    expect(deriveOverall(mk({ merchants: "checking" })).state).toBe("checking");
  });
  it("is an outage when a core service is unavailable, and degraded for anything else that is not fine", () => {
    expect(deriveOverall(mk({ backend: "unavailable" })).state).toBe("outage");
    expect(deriveOverall(mk({ reconciliation: "unavailable" })).state).toBe("degraded");
    expect(deriveOverall(mk({ events: "reconnecting" })).state).toBe("degraded");
    expect(deriveOverall(mk({ database: "degraded" })).state).toBe("degraded");
  });
  it("does not let unverifiable services turn the verdict red or green, but counts them", () => {
    const r = deriveOverall(mk({ visa: "not_configured", events: "unknown" }));
    expect(r).toEqual({ state: "operational", unverified: 2 });
  });
});

describe("visaState", () => {
  it("maps the backend's evidence-based health and never reports available without it", () => {
    expect(visaState("HEALTHY").state).toBe("available");
    expect(visaState("DEGRADED").state).toBe("degraded");
    expect(visaState("IDLE").state).toBe("unknown");
    expect(visaState("NOT_CONFIGURED").state).toBe("not_configured");
    expect(visaState(undefined).state).toBe("unknown");
    expect(visaState("SOMETHING_NEW").state).toBe("unknown");
  });
});
