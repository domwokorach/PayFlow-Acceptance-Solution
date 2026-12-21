"use client";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import { useData } from "../../lib/data";

/**
 * Shown on every page when the Payment API can't be reached. Data already on screen is kept and labelled as
 * last-known; nothing is invented to fill the gap. The dashboard retries by itself (see lib/data.tsx), so the
 * banner says so and clears as soon as a request succeeds.
 */
export function ApiError() {
  const { error, refresh, refreshing, lastSync } = useData();
  if (!error) return null;
  const since = lastSync ? new Date(lastSync).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : null;
  return (
    <Alert severity="error" sx={{ mb: 1.5 }} role="alert"
      action={<Button color="inherit" size="small" disabled={refreshing} onClick={() => void refresh()}>{refreshing ? "Retrying…" : "Retry now"}</Button>}>
      <AlertTitle>Payment API offline</AlertTitle>
      {error} {since ? ` Figures below were last confirmed at ${since} and may be out of date.` : " No payment data is available until the connection recovers."}
    </Alert>
  );
}
