import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

export type IndicatorTone = "success" | "info" | "warning" | "error" | "neutral";

/** Dot (or `icon`) + text status. The marker is decorative; the text is what assistive tech reads. */
export function StatusIndicator({ tone, label, icon }: { tone: IndicatorTone; label: string; icon?: ReactNode }) {
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
      {icon ? <Box aria-hidden component="span" sx={{ display: "inline-flex", color: `${tone}.main` }}>{icon}</Box> : <Box aria-hidden component="span" sx={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, bgcolor: tone === "neutral" ? "text.disabled" : `${tone}.main`, transition: "background-color 200ms" }} />}
      <Typography variant="label" component="span" sx={{ color: tone === "neutral" ? "text.secondary" : `${tone}.text` }}>{label}</Typography>
    </Box>
  );
}
