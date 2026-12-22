import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "../../../lib/server/auth";
import { checkServices } from "../../../lib/server/status";
import type { StatusReport } from "../../../lib/status";

// Authenticated, read-only system status. The probes run here so credentials and the API origin never reach the browser.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Worst case is a cold backend (25s) followed by the authenticated reads (15s).
export const maxDuration = 60;
const headers = { "cache-control": "no-store" };

// Concurrent or rapid refreshes share one set of probes, so the status page cannot be used to hammer a free-tier backend or its database.
const SHARE_MS = 3_000;
const shared = new Map<string, { at: number; report: Promise<StatusReport> }>();
export function resetStatusShareForTests() { shared.clear(); }

export async function GET(request: NextRequest) {
  const gate = await requireSession(request);
  if (!gate.ok) return gate.response;
  const key = gate.readOnly ? "demo" : "operator"; // the two roles probe with different keys
  const hit = shared.get(key);
  if (hit && Date.now() - hit.at < SHARE_MS) return NextResponse.json(await hit.report, { headers });
  const report = checkServices(gate.config);
  shared.set(key, { at: Date.now(), report });
  return NextResponse.json(await report, { headers });
}
