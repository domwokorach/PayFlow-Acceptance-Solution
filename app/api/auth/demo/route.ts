import { NextResponse } from "next/server";
import { getConfig } from "../../../../lib/server/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Public by design: returns the read-only demo login for the sign-in page, and only that. It never reads the operator
 * credentials, and answers 404 when no demo account is configured (or the configuration is invalid).
 */
export async function GET() {
  let demo;
  try { demo = getConfig().demo; } catch { demo = null; }
  if (!demo) return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "cache-control": "no-store" } });
  return NextResponse.json({ username: demo.username, password: demo.password }, { headers: { "cache-control": "no-store" } });
}
