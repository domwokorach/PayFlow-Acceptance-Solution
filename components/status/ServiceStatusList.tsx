import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import HelpOutlineRounded from "@mui/icons-material/HelpOutlineRounded";
import RemoveCircleOutlineRounded from "@mui/icons-material/RemoveCircleOutlineRounded";
import WarningAmberRounded from "@mui/icons-material/WarningAmberRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { STATE_META, type ServiceState, type ServiceStatus } from "../../lib/status";
import { ClockRing } from "../loading-ui/clock-ring";
import { DisconnectIcon } from "../ui/DisconnectIcon";

const SIZE = 20;
/** Icon per state. The ring only appears while a verdict is pending; the disconnect icon only for an unavailable service. */
export function ServiceStateIcon({ state }: { state: ServiceState }) {
  const sx = { fontSize: SIZE };
  switch (state) {
    case "available": return <CheckCircleRounded sx={{ ...sx, color: "success.main" }} />;
    case "degraded": case "reconnecting": return <WarningAmberRounded sx={{ ...sx, color: "warning.main" }} />;
    case "checking": return <Box sx={{ display: "inline-flex", color: "info.main" }}><ClockRing style={{ width: 16, height: 16 }} aria-label="Checking" /></Box>;
    case "unavailable": return <DisconnectIcon sx={{ ...sx, color: "error.main" }} />;
    case "not_configured": return <RemoveCircleOutlineRounded sx={{ ...sx, color: "text.disabled" }} />;
    default: return <HelpOutlineRounded sx={{ ...sx, color: "text.disabled" }} />;
  }
}

/** Availability badge. The label carries the meaning; colour reinforces it. Uses the AA-contrast `text` shades on a tinted fill. */
export function StateBadge({ state }: { state: ServiceState }) {
  const { label, tone } = STATE_META[state];
  return (
    <Chip size="small" label={label} data-state={state}
      sx={(t) => tone === "neutral"
        ? { color: t.vars!.palette.text.secondary, bgcolor: alpha(t.palette.text.secondary, 0.12) }
        : { color: t.vars!.palette[tone].text, bgcolor: alpha(t.palette[tone].main, 0.12) }} />
  );
}

const clock = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** One row per service: icon, name, availability badge, plus the last confirmed time and the probe's response time where known. */
export function ServiceStatusList({ services }: { services: ServiceStatus[] }) {
  return (
    <Box component="ul" aria-label="Services" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {services.map((s) => (
        <Box component="li" key={s.id} data-service={s.id} sx={{ display: "grid", gridTemplateColumns: { xs: "24px 1fr auto", md: "24px minmax(0,1.4fr) minmax(0,1.6fr) 150px auto" }, alignItems: "center", columnGap: 1.5, rowGap: 0.25, px: 2, py: 1.25, minHeight: 56, "& + &": { borderTop: 1, borderColor: "divider" } }}>
          <Box sx={{ display: "grid", placeItems: "center", height: 24 }}><ServiceStateIcon state={s.state} /></Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>{s.name}</Typography>
            <Typography variant="meta" color="text.secondary" component="p">{s.description}</Typography>
          </Box>
          <Box sx={{ gridColumn: { xs: "2 / -1", md: "auto" }, order: { xs: 3, md: 0 }, minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary">{s.detail}</Typography>
          </Box>
          <Box sx={{ gridColumn: { xs: "2 / -1", md: "auto" }, order: { xs: 4, md: 0 } }}>
            <Typography variant="meta" color="text.secondary" component="p">{s.responseMs !== null ? `${s.responseMs} ms` : "No timing"}</Typography>
            <Typography variant="meta" color="text.secondary" component="p">{s.lastOkAt ? `Last OK ${clock(s.lastOkAt)}` : "Not yet verified"}</Typography>
          </Box>
          <Box sx={{ justifySelf: "end" }}><StateBadge state={s.state} /></Box>
        </Box>
      ))}
    </Box>
  );
}
