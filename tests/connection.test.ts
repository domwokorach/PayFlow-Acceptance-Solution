import { describe, expect, it } from "vitest";
import { deriveConnection, retryDelayMs, shouldRetryRead } from "../lib/connection";

const base = { live: "live", error: "", errorKind: null, refreshing: false } as const;

describe("deriveConnection", () => {
  it("is live only when the stream is ready and nothing is failing", () => {
    expect(deriveConnection(base)).toBe("live");
    expect(deriveConnection({ ...base, live: "connecting" })).toBe("connecting");
  });
  it("reports offline for an unreachable API and reconnecting while a retry is in flight", () => {
    expect(deriveConnection({ ...base, live: "reconnecting", error: "x", errorKind: "network" })).toBe("offline");
    expect(deriveConnection({ ...base, live: "reconnecting", error: "x", errorKind: "network", refreshing: true })).toBe("reconnecting");
    expect(deriveConnection({ ...base, error: "x", errorKind: "server" })).toBe("offline"); // never green while reads fail
  });
  it("keeps rejected credentials separate from offline, even mid-retry", () => {
    expect(deriveConnection({ ...base, error: "x", errorKind: "auth", refreshing: true })).toBe("auth_failed");
  });
  it("shows reconnecting when only the stream dropped", () => {
    expect(deriveConnection({ ...base, live: "reconnecting" })).toBe("reconnecting");
  });
});

describe("retry policy", () => {
  it("backs off exponentially with a cap", () => {
    expect([1, 2, 3, 4, 9].map((n) => retryDelayMs(n))).toEqual([5_000, 10_000, 20_000, 30_000, 30_000]);
    expect(retryDelayMs(9, "auth")).toBe(60_000);
  });
  it("retries a transient read once and never retries credential or permission failures", () => {
    expect(shouldRetryRead(0, "network")).toBe(true);
    expect(shouldRetryRead(1, "network")).toBe(false);
    expect(shouldRetryRead(0, "auth")).toBe(false);
    expect(shouldRetryRead(0, "permission")).toBe(false);
  });
});
