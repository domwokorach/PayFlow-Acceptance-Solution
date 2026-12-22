// @vitest-environment jsdom
import { ThemeProvider } from "@mui/material/styles";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoadingState } from "../components/ui/LoadingState";
import { SLOW_AFTER_MS } from "../components/ui/PageLoader";
import { theme } from "../lib/theme";

afterEach(() => vi.useRealTimers());
const wrap = (ui: React.ReactElement) => <ThemeProvider theme={theme}>{ui}</ThemeProvider>;

describe("loading state", () => {
  it("shows the Clock Ring and a reduced-motion rule, and says the API is waking after a slow start", () => {
    vi.useFakeTimers();
    const { container } = render(wrap(<LoadingState rows={2} />));
    expect(screen.getByRole("status", { name: "Loading" })).toBeTruthy();
    expect(container.querySelector("style")?.textContent).toContain("prefers-reduced-motion: reduce");
    expect(screen.queryByText(/waking up/)).toBeNull();
    act(() => { vi.advanceTimersByTime(SLOW_AFTER_MS + 10); });
    expect(screen.getByText(/waking up/)).toBeTruthy();
  });
});

describe("404 page", () => {
  it("is only reachable through notFound(): no data-fetching code calls it", async () => {
    const { execSync } = await import("node:child_process");
    const hits = execSync("grep -rln 'notFound' app components lib || true", { cwd: process.cwd() }).toString().trim();
    expect(hits).toBe(""); // connectivity failures must never render the 404 page
  });
});
