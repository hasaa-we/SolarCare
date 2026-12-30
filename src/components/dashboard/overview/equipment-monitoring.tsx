"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, RadioTower } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { components, monitoringStatus, type MonitoredSystem } from "@/lib/monitoring";

export function EquipmentMonitoring() {
  const [systems, setSystems] = useState<MonitoredSystem[]>([]);
  const [checked, setChecked] = useState(0);
  const [error, setError] = useState("");
  const [component, setComponent] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      const result = await apiRequest<MonitoredSystem[]>("/api/monitoring", { cache: "no-store", signal: controller.signal });
      if (controller.signal.aborted) return;
      if (result.ok) { setSystems(result.data); setError(""); }
      else setError("Monitoring could not refresh. Displayed readings are from the last successful update.");
      setChecked(Date.now());
      timer = setTimeout(refresh, 30_000);
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, []);

  const visible = systems.filter(system => !component || system.snapshot?.alarms?.some(alarm => alarm.component === component));
  return (
    <section className="mt-6 min-w-0 rounded-2xl border bg-card p-4 shadow-sm sm:p-6" aria-labelledby="monitoring-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="monitoring-title" className="flex items-center gap-2 text-lg font-semibold"><Activity className="size-5 text-[var(--workspace-highlight)]" aria-hidden="true" />Equipment monitoring</h2>
        <Link href="/systems" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Manage systems</Link>
      </div>
      {error && <p role="alert" className="my-3 text-sm text-destructive">{error}</p>}
      {!checked && <p role="status">Loading monitoring…</p>}
      {checked > 0 && !error && systems.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Open a system and select Monitoring to connect its equipment.</p>}
      {systems.length > 0 && <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        Show
        <select value={component} onChange={e => setComponent(e.target.value)} className="min-h-11 rounded-lg border bg-background px-3">
          <option value="">All monitored systems</option>
          {Object.entries(components).map(([key, name]) => <option key={key} value={key}>{name} alerts</option>)}
        </select>
      </label>}
      {component && !visible.length && <p className="mt-3 text-sm text-muted-foreground">No matching alarms in the latest reports.</p>}
      <ul className="divide-y">
        {visible.map(system => {
          const data = system.snapshot;
          const status = monitoringStatus(data, checked);
          return (
            <li key={system.id} className="min-w-0 space-y-2 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link className="break-words font-medium hover:underline" href={`/customers/${system.customerId}`}>{system.customerName} · {system.model || "Solar system"}</Link>
                <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium"><RadioTower className="size-3.5" aria-hidden="true" />{status}</span>
              </div>
              {data && <>
                <p className="text-xs text-muted-foreground">Last device reading · <time dateTime={data.observedAt}>{new Date(data.observedAt).toLocaleString()}</time></p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {data.pvWatts !== undefined && <span>Solar {data.pvWatts} W</span>}
                  {data.loadWatts !== undefined && <span>Load {data.loadWatts} W</span>}
                  {data.batteryPercent !== undefined && <span>Battery {data.batteryPercent}%</span>}
                </div>
                {data.alarms?.length ? <ul className="grid gap-2">
                  {data.alarms.filter(alarm => !component || alarm.component === component).map((alarm, index) => <li key={index} className="min-w-0 break-words rounded-lg border-l-2 border-[var(--workspace-highlight)] bg-muted/40 px-3 py-2 text-sm">
                    <strong>{components[alarm.component]}</strong> · {alarm.severity === "fault" ? "Fault" : "Warning"}
                    {alarm.code && <span> · {alarm.code}</span>}
                    <p>{alarm.message}</p>
                  </li>)}
                </ul> : <p className="text-sm text-muted-foreground">{data.alarms && data.status === "online" ? "No alarms in this reading." : "No alarm details reported."}</p>}
              </>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
