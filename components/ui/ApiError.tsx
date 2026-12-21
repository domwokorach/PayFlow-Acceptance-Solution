"use client";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import { useData } from "../../lib/data";

const COPY = {
  network: { title: "Payment API offline", tail: "No payment data is available until the connection recovers." },
  auth: { title: "Payment API authentication failed", tail: "No payment data is available until the dashboard's service credentials are corrected by an administrator." },
  permission: { title: "Permission denied", tail: "This account is not permitted to read this data." },
  server: { title: "Payment API error", tail: "No payment data is available until the API recovers." },
} as const;

/**
 * Shown on every page when the Payment API can't be used, worded by what failed: unreachable, credentials rejected,
 * permission denied or a server error. Data already on screen is kept and labelled as
 * last-known; nothing is invented to fill the gap. The dashboard retries by itself (see lib/data.tsx), so the
 * banner says so and clears as soon as a request succeeds.
 */
export function ApiError() {
  const { error, errorKind, refresh, refreshing, lastSync } = useData();
  if (!error) return null;
  const copy = COPY[errorKind ?? "network"];
  const since = lastSync ? new Date(lastSync).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : null;
  return (
    <Alert severity="error" sx={{ mb: 1.5 }} role="alert"
      action={<Button color="inherit" size="small" disabled={refreshing} onClick={() => void refresh()}>{refreshing ? "Retrying…" : "Retry now"}</Button>}>
      <AlertTitle>{copy.title}</AlertTitle>
      {error} {since ? ` Figures below were last confirmed at ${since} and may be out of date.` : ` ${copy.tail}`}
    </Alert>
  );
}
