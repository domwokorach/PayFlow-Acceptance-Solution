"use client";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { ClockRing } from "../loading-ui/clock-ring";

/** After this long the wait is probably a free-tier cold start, so the wording says so. */
export const SLOW_AFTER_MS = 6_000;

/**
 * Clock Ring with a caption. The height is fixed so content replacing it does not shift the page. It exists only while a
 * request is pending: the callers render it from `loading`, which ends on success and on failure, so it cannot spin forever.
 */
export function PageLoader({ label = "Loading data…", height = 56 }: { label?: string; height?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), SLOW_AFTER_MS); return () => clearTimeout(t); }, []);
  return (
    <Box aria-live="polite" sx={{ display: "flex", alignItems: "center", gap: 1.5, minHeight: height, px: 2, color: "text.secondary" }}>
      <ClockRing style={{ width: 20, height: 20, flexShrink: 0 }} aria-label="Loading" />
      <Typography variant="body2" color="text.secondary">{slow ? "The payment API is waking up. Free hosting can take up to a minute." : label}</Typography>
    </Box>
  );
}
