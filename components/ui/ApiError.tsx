"use client";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import { useEffect, useState } from "react";
import { CONNECTION_TONE, deriveConnection } from "../../lib/connection";
import { useData } from "../../lib/data";
import { DisconnectIcon } from "./DisconnectIcon";

const COPY = {
  network: { title: "Payment API offline", tail: "No payment data is available until the connection recovers." },
  auth: { title: "Payment API authentication failed", tail: "No payment data is available until the dashboard's service credentials are corrected by an administrator. Retrying will not fix this." },
  permission: { title: "Permission denied", tail: "This account is not permitted to read this data." },
  server: { title: "Payment API error", tail: "No payment data is available until the API recovers." },
} as const;

const clock = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/**
 * Connection status banner, shown on every page when the Payment API can't be used. Worded by what failed (unreachable,
 * credentials rejected, permission denied, server error) and coloured by state: red when offline or rejected, amber while a
 * retry is in flight. Data already on screen is kept and labelled as last-known; nothing is invented. The dashboard retries by
 * itself with exponential backoff (lib/data.tsx), says when, and "Retry now" retries immediately.
 */
export function ApiError() {
  const { error, errorKind, refresh, refreshing, lastSync, retryAt, live } = useData();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!error) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [error]);
  if (!error) return null;
  const copy = COPY[errorKind ?? "network"];
  const state = deriveConnection({ live, error, errorKind, refreshing });
  const secs = retryAt ? Math.max(0, Math.ceil((retryAt - now) / 1000)) : null;
  const next = state === "reconnecting" ? "Retrying now…" : state === "auth_failed" ? "Checking again periodically." : secs !== null ? `Retrying automatically in ${secs}s.` : "";
  return (
    <Alert severity={CONNECTION_TONE[state] === "warning" ? "warning" : "error"} icon={<DisconnectIcon fontSize="inherit" />} sx={{ mb: 1.5 }} role="alert"
      action={<Button color="inherit" size="small" disabled={refreshing} onClick={() => void refresh()}>{refreshing ? "Retrying…" : "Retry now"}</Button>}>
      <AlertTitle>{copy.title}</AlertTitle>
      {error} {lastSync ? `Figures below were last confirmed at ${clock(lastSync)} and may be out of date.` : copy.tail} {next}
    </Alert>
  );
}
