import { NextResponse } from "next/server";
import type { ServerConfig } from "./config";

/** Headers sent to the backend are built from nothing: nothing the browser sent (cookies, auth, merchant hints) is forwarded. */
export function upstreamHeaders(config: ServerConfig, accept: string): Headers {
  return new Headers({ "X-Api-Key": config.apiKey, Accept: accept, "User-Agent": "payflow-web-proxy" });
}

const noStore = { "cache-control": "no-store" };
/**
 * `code` lets the dashboard tell failures apart without parsing prose:
 *  upstream_auth (backend rejected our key, 401), permission (key valid but not allowed, 403), upstream_error (5xx),
 *  timeout, unreachable. Messages name no variables or hosts; the server log carries the detail.
 */
export type FailureCode = "upstream_auth" | "permission" | "upstream_error" | "timeout" | "unreachable";
export const jsonError = (error: string, status: number, code?: FailureCode) => NextResponse.json({ error, ...(code && { code }) }, { status, headers: noStore });

export const authRejectedMessage = (readOnly: boolean) => readOnly
  ? "Payment API rejected the demo account's credentials (authentication failed)."
  : "Payment API rejected the dashboard's service credentials (authentication failed).";
export const permissionMessage = (readOnly: boolean) => readOnly
  ? "The demo account is read-only"
  : "Payment API refused this request: the dashboard's API key is valid but not permitted to do this.";

/** Message shown when the backend cannot be reached. Local mode keeps the Docker hint; public mode must not suggest it. */
export const unavailableMessage = (config: ServerConfig) =>
  config.publicDeployment ? "Payment API is starting or unavailable. Free hosting sleeps when idle, so the first request can take up to a minute. Retrying automatically." : "Payment API unavailable — check Docker services";
