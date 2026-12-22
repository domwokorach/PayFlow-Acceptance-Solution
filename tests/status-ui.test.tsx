// @vitest-environment jsdom
import { ThemeProvider } from "@mui/material/styles";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ServiceStatusList } from "../components/status/ServiceStatusList";
import { theme } from "../lib/theme";
import { ORDER, SERVICES, type ServiceState, type ServiceStatus } from "../lib/status";

afterEach(cleanup);
const rows = (over: Partial<Record<string, Partial<ServiceStatus>>> = {}): ServiceStatus[] =>
  ORDER.map((id) => ({ id, ...SERVICES[id], state: "available" as ServiceState, detail: "ok", responseMs: 12, checkedAt: "2026-12-22T10:00:00Z", lastOkAt: Date.parse("2026-12-22T10:00:00Z"), ...over[id] }));
const show = (s: ServiceStatus[]) => render(<ThemeProvider theme={theme}><ServiceStatusList services={s} /></ThemeProvider>);

describe("ServiceStatusList", () => {
  it("shows a name and an availability badge for every service", () => {
    show(rows());
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    for (const { name } of Object.values(SERVICES)) expect(screen.getByText(name)).toBeTruthy();
    expect(document.querySelectorAll('[data-state="available"]')).toHaveLength(8);
  });
  it("shows each state's own label, and no Available badge for anything unverified or failing", () => {
    show(rows({ backend: { state: "unavailable" }, database: { state: "unknown" }, visa: { state: "not_configured" }, events: { state: "reconnecting" }, api: { state: "checking" }, merchants: { state: "degraded" } }));
    const label = (id: string) => within(document.querySelector(`[data-service="${id}"]`) as HTMLElement).getByText(/^(Available|Unavailable|Unknown|Not configured|Reconnecting|Checking|Degraded)$/).textContent;
    expect(["backend", "database", "visa", "events", "api", "merchants"].map(label)).toEqual(["Unavailable", "Unknown", "Not configured", "Reconnecting", "Checking", "Degraded"]);
  });
  it("uses the Clock Ring while checking and the disconnect icon when unavailable", () => {
    show(rows({ api: { state: "checking" }, backend: { state: "unavailable" } }));
    expect(within(document.querySelector('[data-service="api"]') as HTMLElement).getByRole("status", { name: "Checking" })).toBeTruthy();
    expect(document.querySelector('[data-service="backend"] svg path[d^="M3.9 12"]')).toBeTruthy();
  });
  it("says when a service has never been verified and shows timing only when it was measured", () => {
    show(rows({ visa: { responseMs: null, lastOkAt: null } }));
    const visa = document.querySelector('[data-service="visa"]') as HTMLElement;
    expect(within(visa).getByText("Not yet verified")).toBeTruthy();
    expect(within(visa).getByText("No timing")).toBeTruthy();
    expect(within(document.querySelector('[data-service="api"]') as HTMLElement).getByText("12 ms")).toBeTruthy();
  });
});
