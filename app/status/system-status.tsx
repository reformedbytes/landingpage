"use client";

import { useEffect, useState } from "react";
import { BatteryCharging, HardDrive, PlugZap, RadioTower } from "lucide-react";
import { Container } from "@/components/ui/container";

type Battery = {
  chargePercent: number;
  healthPercent: number | null;
  acConnected: boolean | null;
  state: string | null;
  cycles: number | null;
};
type Host = {
  uptimeSeconds: number;
  loadAverage: number;
  diskFreeBytes: number | null;
  diskTotalBytes: number | null;
  battery: Battery | null;
};
type Status = {
  checkedAt: string;
  pi: Host;
  decoder: { online: boolean; lastSeen: string | null; host: Host | null };
};

function bytes(value: number | null) {
  return value === null ? "—" : `${Math.round(value / 1024 ** 3)} GB`;
}

function age(seconds: number | null) {
  if (seconds === null) return "—";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return days ? `${days}d ${hours}h` : `${hours}h`;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="border-t border-border py-4"><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 font-mono text-base text-foreground">{value}</dd></div>;
}

export function SystemStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch("/api/system-status", { cache: "no-store" });
        if (!response.ok) throw new Error("Status unavailable");
        const data = await response.json() as Status;
        if (active) { setStatus(data); setError(false); }
      } catch {
        if (active) { setStatus(null); setError(true); }
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const battery = status?.decoder.host?.battery;
  const lastSeen = status?.decoder.lastSeen;
  return (
    <Container className="py-16 sm:py-24">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Infrastructure</p>
      <h1 className="font-display text-4xl text-foreground sm:text-5xl">System status</h1>
      <p className="mt-4 max-w-prose text-muted">Live readings from the FireMap Pi and decoder. Refreshes every 30 seconds.</p>
      {error && <p role="alert" className="mt-8 rounded-xl border border-accent/40 bg-surface p-5 text-foreground">Status is unavailable. The last check could not reach the Pi.</p>}
      {!status && !error && <p role="status" className="mt-8 text-muted">Checking systems…</p>}
      {status && <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8" aria-label="Decoder status">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-sm text-accent">Audio processing</p><h2 className="mt-1 font-display text-2xl">Decoder</h2></div>
            <span className={`rounded-full px-3 py-1 text-sm ${status.decoder.online ? "bg-emerald-500/10 text-emerald-300" : "bg-accent/10 text-accent"}`}>{status.decoder.online ? "Online" : "Offline"}</span>
          </div>
          <div className="mt-8 rounded-xl border border-border bg-surface-2 p-6">
            <div className="flex items-center gap-2 text-muted"><BatteryCharging size={20} aria-hidden /> Battery charge</div>
            <div className="mt-3 font-display text-6xl tabular-nums">{status.decoder.online && battery ? `${battery.chargePercent}%` : "—"}</div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-accent" style={{ width: `${status.decoder.online ? battery?.chargePercent ?? 0 : 0}%` }} /></div>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted"><PlugZap size={16} aria-hidden /> {battery?.acConnected === null || !status.decoder.online ? "AC unknown" : battery?.acConnected ? "AC connected" : "On battery"}{status.decoder.online && battery?.state ? ` · ${battery.state}` : ""}</p>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-6">
            <Metric label="Battery health" value={status.decoder.online && battery?.healthPercent !== null && battery?.healthPercent !== undefined ? `${battery.healthPercent}%` : "—"} />
            <Metric label="Cycles" value={status.decoder.online ? battery?.cycles?.toString() ?? "—" : "—"} />
            <Metric label="Uptime" value={status.decoder.online ? age(status.decoder.host?.uptimeSeconds ?? null) : "—"} />
            <Metric label="Disk free" value={status.decoder.online ? bytes(status.decoder.host?.diskFreeBytes ?? null) : "—"} />
          </dl>
          <p className="mt-4 text-sm text-muted">Last report {lastSeen ? new Date(lastSeen).toLocaleString() : "never"}</p>
        </section>
        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8" aria-label="Pi status">
          <div className="flex items-start justify-between gap-4">
            <div><p className="flex items-center gap-2 text-sm text-accent"><RadioTower size={16} aria-hidden /> FireMap server</p><h2 className="mt-1 font-display text-2xl">Pi</h2></div>
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300">Online</span>
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-x-6">
            <Metric label="Uptime" value={age(status.pi.uptimeSeconds)} />
            <Metric label="Load average" value={status.pi.loadAverage.toFixed(2)} />
            <Metric label="Disk free" value={bytes(status.pi.diskFreeBytes)} />
            <Metric label="Disk capacity" value={bytes(status.pi.diskTotalBytes)} />
          </dl>
          <p className="mt-6 flex items-center gap-2 text-sm text-muted"><HardDrive size={16} aria-hidden /> Checked {new Date(status.checkedAt).toLocaleString()}</p>
        </section>
      </div>}
    </Container>
  );
}
