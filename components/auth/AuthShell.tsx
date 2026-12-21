import type { ReactNode } from "react";
import WorldMap from "@/components/ui/world-map";

/** Illustrative payment corridors between acceptance hubs; decorative only. */
const corridors = [
  { start: { lat: 6.5244, lng: 3.3792 }, end: { lat: 51.5074, lng: -0.1278 } },     // Lagos – London
  { start: { lat: 51.5074, lng: -0.1278 }, end: { lat: 40.7128, lng: -74.006 } },   // London – New York
  { start: { lat: 40.7128, lng: -74.006 }, end: { lat: -23.5505, lng: -46.6333 } }, // New York – São Paulo
  { start: { lat: 6.5244, lng: 3.3792 }, end: { lat: -1.2921, lng: 36.8219 } },     // Lagos – Nairobi
  { start: { lat: -1.2921, lng: 36.8219 }, end: { lat: 25.2048, lng: 55.2708 } },   // Nairobi – Dubai
  { start: { lat: 25.2048, lng: 55.2708 }, end: { lat: 1.3521, lng: 103.8198 } },   // Dubai – Singapore
];

/**
 * Split-screen sign-in layout (shadcn login-02): the form on the left, a decorative map on the right. The map panel is
 * hidden below lg, where the form takes the full width. The panel is navy in both colour schemes.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="pf-auth grid min-h-dvh overflow-x-clip bg-background text-foreground lg:grid-cols-2">
      <div className="flex min-h-dvh min-w-0 flex-col items-center justify-center px-6 py-10 sm:px-10 md:px-14">
        <div className="flex w-full max-w-sm min-w-0 flex-col items-center gap-8">
          {/* The logo's wordmark is white, so it sits on a navy plate to stay legible on the light form panel. */}
          <div className="rounded-xl bg-[#0B1220] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="PayFlow Acceptance Solution" width={2172} height={724} className="block h-auto w-[clamp(220px,60vw,280px)] max-w-full" />
          </div>
          <div className="w-full min-w-0">{children}</div>
        </div>
      </div>

      <aside aria-hidden="true" className="relative isolate hidden overflow-hidden bg-(--pf-panel) text-(--pf-panel-foreground) lg:flex lg:flex-col lg:justify-end">
        <div className="absolute inset-0 -z-10 flex items-center justify-center bg-[radial-gradient(70%_55%_at_50%_42%,var(--pf-glow),transparent)]">
          <WorldMap dots={corridors} tone="dark" className="w-[max(100%,56rem)] shrink-0" />
        </div>
        <div className="flex max-w-md flex-col gap-3 p-12">
          <p className="m-0 text-xs font-medium tracking-[0.18em] text-(--pf-map-line) uppercase">Global acceptance</p>
          <p className="m-0 text-2xl leading-snug font-semibold tracking-tight text-balance">Every payment corridor, one operations view.</p>
          <p className="m-0 text-sm text-(--pf-panel-muted)">Illustrative routes. Sandbox payments only.</p>
        </div>
      </aside>
    </main>
  );
}
