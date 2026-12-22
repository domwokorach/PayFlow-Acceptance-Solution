"use client";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { ServiceStatusList } from "../../../components/status/ServiceStatusList";
import { ClockRing } from "../../../components/loading-ui/clock-ring";
import { DisconnectIcon } from "../../../components/ui/DisconnectIcon";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Panel } from "../../../components/ui/Panel";
import { StatusIndicator } from "../../../components/ui/StatusIndicator";
import { OVERALL_META } from "../../../lib/status";
import { useSystemStatus } from "../../../lib/system-status";

export default function SystemStatusPage() {
  const { services, overall, checking, refresh, checkedAt } = useSystemStatus(30_000);
  const meta = OVERALL_META[overall.state];
  return (
    <>
      <PageHeader title="System status" subtitle="Live availability of the services behind PayFlow, verified by read-only checks."
        actions={<Button variant="outlined" color="inherit" size="small" disabled={checking} onClick={() => void refresh()}
          startIcon={checking ? <Box sx={{ display: "inline-flex" }}><ClockRing style={{ width: 14, height: 14 }} aria-label="Checking" /></Box> : <RefreshRounded />}>{checking ? "Checking…" : "Refresh status"}</Button>} />
      <Box role="status" aria-live="polite" sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper", px: 2, py: 1.5, mb: 1.5 }}>
        <Typography variant="h3" component="h2" sx={{ display: "inline-flex" }}>
          <StatusIndicator tone={meta.tone} label={meta.label} icon={overall.state === "outage" ? <DisconnectIcon sx={{ fontSize: 18 }} /> : undefined} />
        </Typography>
        <Typography variant="meta" color="text.secondary">
          {checkedAt ? `Last checked ${new Date(checkedAt).toLocaleTimeString("en-GB")}` : "Waiting for the first check"}
          {overall.unverified > 0 && overall.state !== "checking" ? ` · ${overall.unverified} service${overall.unverified === 1 ? "" : "s"} not verified` : ""}
        </Typography>
      </Box>
      <Panel title="Services" subtitle="A service shows Available only after a check succeeded." flush>
        <ServiceStatusList services={services} />
      </Panel>
      <Typography variant="meta" color="text.secondary" component="p" sx={{ mt: 1.5 }}>
        Checks run every 30 seconds while this page is open. Free-tier hosting sleeps when idle, so the first check after a quiet period can take up to a minute.
        The database is verified by a real read, and Visa reflects the backend&apos;s record of recent sandbox operations rather than a live call to Visa.
      </Typography>
    </>
  );
}
