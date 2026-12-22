"use client";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { useSystemStatus } from "../../lib/system-status";
import { OVERALL_META, STATE_META } from "../../lib/status";
import { ClockRing } from "../loading-ui/clock-ring";
import { StatusIndicator } from "../ui/StatusIndicator";
import { DisconnectIcon } from "../ui/DisconnectIcon";

/** Compact availability strip for the Overview: one overall verdict, a dot per service and a link to the details. Polls slowly (every 2 minutes, visible tab only). */
export function SystemStatusSummary() {
  const { services, overall, initial } = useSystemStatus(120_000);
  const meta = OVERALL_META[overall.state];
  return (
    <Box component="section" aria-label="System availability" sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper", px: 1.5, minHeight: 44, mb: 1.5 }}>
      {initial ? <Box sx={{ display: "inline-flex", color: "info.main" }}><ClockRing style={{ width: 14, height: 14 }} aria-label="Checking systems" /></Box> : null}
      <Box role="status"><StatusIndicator tone={meta.tone} label={meta.label} icon={overall.state === "outage" ? <DisconnectIcon sx={{ fontSize: 16 }} /> : undefined} /></Box>
      {overall.unverified > 0 && overall.state !== "checking" ? <Typography variant="meta" color="text.secondary">{overall.unverified} not verified</Typography> : null}
      <Box sx={{ display: "flex", gap: 0.75, alignItems: "center" }}>
        {services.map((s) => (
          <Tooltip key={s.id} title={`${s.name}: ${STATE_META[s.state].label}`}>
            <Box component="span" role="img" aria-label={`${s.name}: ${STATE_META[s.state].label}`} sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: STATE_META[s.state].tone === "neutral" ? "text.disabled" : `${STATE_META[s.state].tone}.main` }} />
          </Tooltip>
        ))}
      </Box>
      <Box sx={{ flex: 1 }} />
      <Link component={NextLink} href="/settings/status" underline="hover" variant="body2" sx={{ display: "inline-flex", alignItems: "center" }}>System status<ChevronRightRounded fontSize="small" /></Link>
    </Box>
  );
}
