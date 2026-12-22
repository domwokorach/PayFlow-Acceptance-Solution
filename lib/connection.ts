import type { FailureKind } from "./api";
import type { LiveStatus } from "./live";

/** What the header and banner show. `auth_failed` is kept apart from `offline`: retrying cannot fix rejected credentials. */
export type ConnectionState = "live" | "connecting" | "reconnecting" | "offline" | "auth_failed";

export interface ConnectionInput {
  live: LiveStatus;
  /** Non-empty when the latest API request failed. */
  error: string;
  errorKind: FailureKind | null;
  /** A request is in flight right now. */
  refreshing: boolean;
}

/**
 * Derives the one state shown to the user from real signals only (event stream status and request outcomes).
 * Nothing here reports "live" unless the stream reported ready, and a rejected credential always wins.
 */
export function deriveConnection({ live, error, errorKind, refreshing }: ConnectionInput): ConnectionState {
  if (error && errorKind === "auth") return "auth_failed";
  if (live === "live" && !error) return "live";
  if (error) return refreshing ? "reconnecting" : "offline";
  if (live === "reconnecting") return "reconnecting";
  return "connecting";
}

export const CONNECTION_TONE = { live: "success", connecting: "info", reconnecting: "warning", offline: "error", auth_failed: "error" } as const;
export const CONNECTION_LABEL: Record<ConnectionState, string> = { live: "Live", connecting: "Connecting…", reconnecting: "Reconnecting…", offline: "Offline", auth_failed: "Authentication failed" };

const BASE_MS = 5_000, CAP_MS = 30_000, AUTH_CAP_MS = 60_000;
/** Exponential backoff between automatic retries of a failed read: 5s, 10s, 20s, then 30s (60s for rejected credentials). */
export function retryDelayMs(failures: number, kind: FailureKind | null = null): number {
  return Math.min(kind === "auth" ? AUTH_CAP_MS : CAP_MS, BASE_MS * 2 ** Math.max(0, failures - 1));
}

/** In-request retries for a read. Credentials and permission problems are not retried; a transient failure gets one quick retry. */
export function shouldRetryRead(failureCount: number, kind: FailureKind): boolean {
  return (kind === "network" || kind === "server") && failureCount < 1;
}
