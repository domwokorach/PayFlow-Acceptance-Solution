"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useData } from "./data";
import { deriveOverall, ORDER, SERVICES, type ServiceId, type ServiceState, type ServiceStatus, type StatusReport } from "./status";

type Stored = { report: StatusReport; lastOk: Partial<Record<ServiceId, number>> };
const KEY = ["system-status"];
let eventsOkAt: number | null = null; // when the event stream was last seen live; survives page changes within the tab

/**
 * Runs the server-side checks on a bounded interval (only while a component using this hook is mounted and the tab is visible),
 * and adds the one service only this browser can verify: its own event-stream connection. The last time each service was
 * found available is remembered across polls. If the status request itself fails, the dashboard is shown unavailable and
 * nothing else is claimed: the other services become unknown rather than keeping a stale green.
 */
export function useSystemStatus(refetchMs: number) {
  const qc = useQueryClient();
  const { live } = useData();
  const q = useQuery<Stored>({
    queryKey: KEY, refetchInterval: refetchMs, staleTime: 10_000, retry: 0,
    queryFn: async () => {
      const report = await api.status();
      const lastOk = { ...(qc.getQueryData<Stored>(KEY)?.lastOk ?? {}) };
      for (const s of report.services) if (s.state === "available" && s.checkedAt) lastOk[s.id] = Date.parse(s.checkedAt);
      return { report, lastOk };
    },
  });
  const [liveAt, setLiveAt] = useState<number | null>(eventsOkAt);
  useEffect(() => {
    const mark = () => { eventsOkAt = Date.now(); setLiveAt(eventsOkAt); };
    if (live === "live") mark();
    return () => { if (live === "live") mark(); }; // leaving "live" records the last moment it was verified
  }, [live]);

  const services = useMemo<ServiceStatus[]>(() => {
    const row = (id: ServiceId, state: ServiceState, detail: string, extra: Partial<ServiceStatus> = {}): ServiceStatus =>
      ({ id, ...SERVICES[id], state, detail, responseMs: null, checkedAt: null, lastOkAt: q.data?.lastOk[id] ?? null, ...extra });
    const events = live === "live" ? row("events", "available", "Receiving live updates.", { lastOkAt: liveAt })
      : live === "reconnecting" ? row("events", "reconnecting", "Live updates were interrupted; reconnecting automatically.", { lastOkAt: liveAt })
      : live === "connecting" ? row("events", "checking", "Establishing the live connection.")
      : row("events", "unknown", "The live connection is closed.");
    if (q.isError) {
      const why = "Not verified: the status check failed.";
      return ORDER.map((id) => id === "dashboard" ? row(id, "unavailable", "The dashboard server could not be reached.")
        : id === "events" ? events : row(id, "unknown", why));
    }
    if (!q.data) return ORDER.map((id) => id === "events" ? events : row(id, "checking", "Checking…"));
    const byId = new Map(q.data.report.services.map((s) => [s.id, s]));
    return ORDER.map((id) => id === "events" ? events : { ...byId.get(id)!, lastOkAt: q.data!.lastOk[id] ?? null });
  }, [q.data, q.isError, live, liveAt]);

  return { services, overall: deriveOverall(services), checking: q.isFetching, initial: q.isPending, refresh: () => q.refetch(), checkedAt: q.data ? Date.parse(q.data.report.checkedAt) : null };
}
