"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { deleteSystem } from "@/lib/systems-api";
import { SystemForm } from "@/components/dashboard/systems/system-form";
import { MonitoringSetup } from "./monitoring-setup";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Battery, CalendarDays, ClipboardList, Eye, PanelTop, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  BATTERY_TYPE_LABELS,
  INVERTER_TYPE_LABELS,
  PANEL_TYPE_LABELS,
  totalBatteryKwh,
  totalPanelKw,
} from "@/lib/equipment";
import { SystemPlanSection } from "@/components/dashboard/subscriptions/system-plan-section";
import type { SystemDto } from "@/lib/systems-api";

export function SystemCard({ system, index = 0, onUpdated }: { system: SystemDto; index?: number; onUpdated?: () => void }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const panelKw = totalPanelKw(system.panelCount, system.panelWattage);
  const batteryKwh = totalBatteryKwh(
    system.batteryCount,
    system.batteryVoltage,
    system.batteryCapacityAh,
  );

  return (
    <article
      className={`group relative block min-w-0 overflow-hidden rounded-3xl border border-border/80 bg-card p-5 sm:p-6 transition-[box-shadow,transform] duration-500 ease-out hover:border-primary/25 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none ${
        index === 1 ? "motion-safe:delay-75" : index > 1 ? "motion-safe:delay-150" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--workspace-highlight-border)] bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-300 ease-out motion-safe:group-hover:scale-105">
            <PanelTop className="size-5" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Solar system</p>
            <p className="mt-1 truncate text-lg font-semibold tracking-tight">{system.customerName}</p>
          </div>
        </div>
        <Link
          href={`/customers/${system.customerId}`}
          aria-label={`Open ${system.customerName}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-muted/40 text-muted-foreground transition-transform duration-300 ease-out hover:border-primary/20 hover:bg-primary/10 hover:text-primary motion-safe:hover:translate-x-0.5 motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Metric icon={PanelTop} label="Panel capacity" value={panelKw === null ? "Not recorded" : `${panelKw} kW`} />
        <Metric icon={Battery} label="Battery storage" value={batteryKwh === null ? "Not recorded" : `${batteryKwh} kWh`} />
      </div>

      <div className="mt-5">
        <SystemPlanSection system={system} />
      </div>

      <div className="mt-5 flex flex-col items-start justify-between gap-2 border-t pt-4 sm:flex-row sm:flex-wrap sm:items-center">
        <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
          Installed {system.installedAt}
        </span>
        <SystemDetailsDialog system={system} panelKw={panelKw} batteryKwh={batteryKwh} />
        <MonitoringSetup systemId={system.id} owner />
        <Dialog open={editing} onOpenChange={setEditing}>
          <DialogTrigger asChild><Button variant="outline" className="h-11">Edit system</Button></DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-5xl"><DialogHeader><DialogTitle>Edit solar system</DialogTitle><DialogDescription>Update equipment and installation details.</DialogDescription></DialogHeader><SystemForm customerId={system.customerId} system={system} inDialog onSaved={() => { setEditing(false); onUpdated?.(); }} /></DialogContent>
        </Dialog>
        <Dialog open={deleting} onOpenChange={setDeleting}>
          <DialogTrigger asChild><Button variant="outline" className="h-11 text-destructive">Delete system</Button></DialogTrigger>
          <DialogContent className="sm:max-w-sm"><DialogHeader><DialogTitle>Delete this solar system?</DialogTitle><DialogDescription>Systems with maintenance plan history cannot be deleted.</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" className="h-11" onClick={() => setDeleting(false)}>Cancel</Button><Button variant="destructive" className="h-11" disabled={busy} onClick={async () => { setBusy(true); try { const result = await deleteSystem(system.id); if (!result.ok) { toast.error(result.message); return; } setDeleting(false); onUpdated?.(); toast.success("System deleted"); } finally { setBusy(false); } }}>{busy ? "Deleting..." : "Delete system"}</Button></div></DialogContent>
        </Dialog>
      </div>
    </article>
  );
}

function SystemDetailsDialog({
  system,
  panelKw,
  batteryKwh,
}: {
  system: SystemDto;
  panelKw: number | null;
  batteryKwh: number | null;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-foreground transition-transform duration-300 ease-out hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <Eye className="size-4" aria-hidden="true" />
          View full system
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] rounded-3xl sm:max-w-3xl gap-5 overflow-y-auto p-5 data-open:slide-in-from-bottom-2 data-open:duration-300 data-closed:duration-200 sm:p-6">
        <DialogHeader className="pr-10">
          <DialogTitle className="text-xl">{system.customerName}&apos;s solar system</DialogTitle>
          <DialogDescription>Installed {system.installedAt}. Equipment details are ready for your maintenance team.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <Metric icon={PanelTop} label="Panel capacity" value={panelKw === null ? "Not recorded" : `${panelKw} kW`} />
          <Metric icon={Battery} label="Battery storage" value={batteryKwh === null ? "Not recorded" : `${batteryKwh} kWh`} />
        </div>

        <div className="space-y-4">
          <EquipmentGroup icon={PanelTop} title="Panels" rows={[
            ["Brand", system.panelBrand],
            ["Model", system.panelModel],
            ["Type", system.panelType ? PANEL_TYPE_LABELS[system.panelType] : null],
            ["Quantity", system.panelCount === null ? null : `${system.panelCount} panels`],
            ["Power", system.panelWattage === null ? null : `${system.panelWattage} W each`],
          ]} />
          <EquipmentGroup icon={Zap} title="Inverter" rows={[
            ["Brand", system.inverterBrand],
            ["Model", system.inverterModel],
            ["Type", system.inverterType ? INVERTER_TYPE_LABELS[system.inverterType] : null],
            ["Power", system.inverterPowerWatts === null ? null : `${system.inverterPowerWatts} W`],
            ["Quantity", `${system.inverterCount} inverter${system.inverterCount === 1 ? "" : "s"}`],
          ]} />
          <EquipmentGroup icon={Battery} title="Batteries" rows={[
            ["Brand", system.batteryBrand],
            ["Model", system.batteryModel],
            ["Type", system.batteryType ? BATTERY_TYPE_LABELS[system.batteryType] : null],
            ["Quantity", `${system.batteryCount} batter${system.batteryCount === 1 ? "y" : "ies"}`],
            ["Voltage", system.batteryVoltage === null ? null : `${system.batteryVoltage} V each`],
            ["Capacity", system.batteryCapacityAh === null ? null : `${system.batteryCapacityAh} Ah each`],
          ]} />
          {system.notes && (
            <div className="rounded-2xl border border-border/70 bg-muted/25 p-4 sm:p-5">
              <p className="inline-flex items-center gap-2 text-sm font-semibold"><ClipboardList className="size-4 text-primary" aria-hidden="true" />Installation notes</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{system.notes}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof PanelTop;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border/70 bg-muted/35 p-3.5 transition-shadow duration-300 group-hover:bg-muted/70">
      <Icon className={`size-4 ${Icon === Battery ? "text-[var(--workspace-highlight)]" : "text-[var(--workspace-highlight)]"}`} aria-hidden="true" />
      <p className="mt-3 text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold tracking-tight">{value}</p>
    </div>
  );
}

function EquipmentGroup({
  icon: Icon,
  title,
  rows,
}: {
  icon: typeof PanelTop;
  title: string;
  rows: Array<[string, string | null]>;
}) {
  return (
    <section className="rounded-xl border bg-muted/30 p-4">
      <h3 className="inline-flex items-center gap-2 text-sm font-semibold"><Icon className={`size-4 ${Icon === Battery ? "text-[var(--workspace-highlight)]" : Icon === Zap ? "text-[var(--workspace-highlight)]" : "text-[var(--workspace-highlight)]"}`} aria-hidden="true" />{title}</h3>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 wrap-break-word text-sm font-medium">{value ?? "Not recorded"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
