"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Battery, CalendarDays, PanelTop, Zap } from "lucide-react";
import { Field, selectClassName } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BATTERY_TYPES,
  BATTERY_TYPE_LABELS,
  INVERTER_TYPES,
  INVERTER_TYPE_LABELS,
  PANEL_TYPES,
  PANEL_TYPE_LABELS,
  totalBatteryKwh,
  totalPanelKw,
} from "@/lib/equipment";
import { toOptionalNumber, toOptionalString } from "@/lib/form-helpers";
import { createSystem, updateSystem, type SystemDto } from "@/lib/systems-api";
import { systemSchema, type SystemInput } from "@/server/validators/system";

// Common brands stocked by Lebanese solar suppliers. Inputs stay free-text so
// installers can record any brand already present at a customer's site.
const PANEL_BRANDS = [
  "Jinko Solar",
  "LONGi Solar",
  "Trina Solar",
  "JA Solar",
  "Canadian Solar",
  "Hanwha Q Cells",
  "DMEGC",
  "Philadelphia Solar",
];

const INVERTER_BRANDS = [
  "Deye",
  "Growatt",
  "Solis",
  "Felicity Solar",
  "Sungrow",
  "Huawei",
  "SMA",
  "Fronius",
  "Schneider Electric",
  "MUST",
  "Sako Solar",
  "Welion",
];

const BATTERY_BRANDS = [
  "Dyness",
  "Pylontech",
  "GSL Energy",
  "Felicity Solar",
  "Deye",
  "Forse",
  "Delta Battery",
];

const FORM_SECTIONS = [
  { id: "panels", label: "Panels", icon: PanelTop },
  { id: "inverter", label: "Inverter", icon: Zap },
  { id: "batteries", label: "Batteries", icon: Battery },
  { id: "installation", label: "Installation", icon: CalendarDays },
];

export function SystemForm({ customerId, system, onSaved, inDialog = false }: { customerId: string; system?: SystemDto; onSaved?: () => void; inDialog?: boolean }) {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState("panels");
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SystemInput>({
    resolver: zodResolver(systemSchema),
    defaultValues: system ? Object.fromEntries(Object.entries(system).map(([key, value]) => [key, value ?? undefined])) as Partial<SystemInput> : { customerId, inverterCount: 1, batteryCount: 0, installedAt: "" },
  });

  // Subscribe only to the inputs used by the live capacity totals.
  const [panelCount, panelWattage, batteryCount, batteryVoltage, batteryCapacityAh] = useWatch({
    control,
    name: ["panelCount", "panelWattage", "batteryCount", "batteryVoltage", "batteryCapacityAh"],
  });
  const panelKw = totalPanelKw(panelCount, panelWattage);
  const batteryKwh = totalBatteryKwh(batteryCount, batteryVoltage, batteryCapacityAh);

  async function onSubmit(values: SystemInput) {
    const result = system ? await updateSystem(system.id, values) : await createSystem(values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(system ? "System updated" : "System saved");
    if (system) onSaved?.(); else router.push(`/customers/${customerId}`);
  }

  function goToSection(id: string) {
    const section = document.getElementById(id);
    if (!section) return;

    setActiveSection(id);
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    section.focus({ preventScroll: true });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-4xl space-y-6" noValidate>
      <nav aria-label="System form sections" className={`sticky z-20 rounded-2xl border border-border/80 bg-card/95 p-2 shadow-sm backdrop-blur-md ${inDialog ? "top-0" : "top-20"}`}>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {FORM_SECTIONS.map(({ id, label, icon: Icon }) => {
            const isActive = activeSection === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => goToSection(id)}
                aria-pressed={isActive}
                className={`flex h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium transition-[box-shadow,transform] duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] ${
                  isActive
                    ? "bg-secondary text-foreground shadow-sm ring-1 ring-border"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className={`size-4 ${id === "panels" ? "text-[var(--workspace-highlight)]" : id === "batteries" ? "text-[var(--workspace-highlight)]" : id === "inverter" ? "text-[var(--workspace-highlight)]" : "text-muted-foreground"}`} aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ---------------- PANELS (finished: copy these patterns for the other sections) ---------------- */}
      <section id="panels" tabIndex={-1} className={`group relative overflow-hidden space-y-5 rounded-2xl border bg-card p-5 shadow-sm transition-[box-shadow,transform] duration-500 ease-out hover:border-primary/25 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 sm:p-6 ${inDialog ? "scroll-mt-32 sm:scroll-mt-20" : "scroll-mt-48"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-32 rounded-full bg-primary/8 blur-3xl transition-transform duration-700 motion-safe:group-hover:scale-150" />
        <div className="relative flex items-start gap-4 border-b pb-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-500 motion-safe:group-hover:rotate-3">
            <PanelTop className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Panels</h2>
            <p className="mt-1 text-sm text-muted-foreground">Add the panels installed on this system.</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* A text field */}
          <Field label="Brand" htmlFor="panelBrand" error={errors.panelBrand?.message}>
            <Input
              id="panelBrand"
              list="panel-brand-options"
              placeholder="Choose or type a brand"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("panelBrand")}
            />
          </Field>

          <Field label="Model" htmlFor="panelModel" error={errors.panelModel?.message}>
            <Input id="panelModel" className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15" {...register("panelModel")} />
          </Field>

          {/* A dropdown: a plain <select> works directly with register() */}
          <Field label="Type" htmlFor="panelType" error={errors.panelType?.message}>
            <select
              id="panelType"
              className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
              {...register("panelType", { setValueAs: toOptionalString })}
            >
              <option value="">Select type</option>
              {PANEL_TYPES.map((type) => (
                <option key={type} value={type}>
                  {PANEL_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>

          {/* An optional number: setValueAs turns an empty box into "no value" */}
          <Field label="Number of panels" htmlFor="panelCount" error={errors.panelCount?.message}>
            <Input
              id="panelCount"
              type="number"
              inputMode="numeric"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("panelCount", { setValueAs: toOptionalNumber })}
            />
          </Field>

          <Field label="Watts per panel" htmlFor="panelWattage" error={errors.panelWattage?.message}>
            <Input
              id="panelWattage"
              type="number"
              inputMode="numeric"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("panelWattage", { setValueAs: toOptionalNumber })}
            />
          </Field>
        </div>

        {panelKw !== null && (
          <p className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-foreground">
            <PanelTop className="size-4 text-[var(--workspace-highlight)]" aria-hidden="true" />
            Total panel capacity: {panelKw} kW
          </p>
        )}
      </section>

      {/* ---------------- INVERTER ---------------- */}
      <section id="inverter" tabIndex={-1} className={`group relative overflow-hidden space-y-5 rounded-2xl border bg-card/80 p-5 shadow-sm transition-[box-shadow,transform] duration-500 ease-out hover:border-primary/25 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:delay-75 motion-safe:duration-500 sm:p-6 ${inDialog ? "scroll-mt-32 sm:scroll-mt-20" : "scroll-mt-40"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-32 rounded-full bg-primary/8 blur-3xl transition-transform duration-700 motion-safe:group-hover:scale-150" />
        <div className="relative flex items-start gap-4 border-b pb-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-500 motion-safe:group-hover:rotate-3">
            <Zap className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Inverter</h2>
            <p className="mt-1 text-sm text-muted-foreground">Record the inverter that controls the system.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand" htmlFor="inverterBrand" error={errors.inverterBrand?.message}>
            <Input
              id="inverterBrand"
              list="inverter-brand-options"
              placeholder="Choose or type a brand"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("inverterBrand")}
            />
          </Field>

          <Field label="Model" htmlFor="inverterModel" error={errors.inverterModel?.message}>
            <Input id="inverterModel" className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15" {...register("inverterModel")} />
          </Field>

          <Field label="Type" htmlFor="inverterType" error={errors.inverterType?.message}>
            <select
              id="inverterType"
              className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
              {...register("inverterType", { setValueAs: toOptionalString })}
            >
              <option value="">Select type</option>
              {INVERTER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {INVERTER_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Power (watts)" htmlFor="inverterPowerWatts" error={errors.inverterPowerWatts?.message}>
            <Input
              id="inverterPowerWatts"
              type="number"
              inputMode="numeric"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("inverterPowerWatts", { setValueAs: toOptionalNumber })}
            />
          </Field>

          <Field label="Number of inverters" htmlFor="inverterCount" error={errors.inverterCount?.message}>
            <Input
              id="inverterCount"
              type="number"
              inputMode="numeric"
              min="1"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              aria-invalid={!!errors.inverterCount}
              {...register("inverterCount", { valueAsNumber: true })}
            />
          </Field>
        </div>
      </section>

      {/* ---------------- BATTERIES ---------------- */}
      <section id="batteries" tabIndex={-1} className={`group relative overflow-hidden space-y-5 rounded-2xl border bg-card/80 p-5 shadow-sm transition-[box-shadow,transform] duration-500 ease-out hover:border-primary/25 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:delay-150 motion-safe:duration-500 sm:p-6 ${inDialog ? "scroll-mt-32 sm:scroll-mt-20" : "scroll-mt-40"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-32 rounded-full bg-primary/8 blur-3xl transition-transform duration-700 motion-safe:group-hover:scale-150" />
        <div className="relative flex items-start gap-4 border-b pb-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-500 motion-safe:group-hover:rotate-3">
            <Battery className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Batteries</h2>
            <p className="mt-1 text-sm text-muted-foreground">Keep the storage details ready for the next visit.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand" htmlFor="batteryBrand" error={errors.batteryBrand?.message}>
            <Input
              id="batteryBrand"
              list="battery-brand-options"
              placeholder="Choose or type a brand"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("batteryBrand")}
            />
          </Field>

          <Field label="Model" htmlFor="batteryModel" error={errors.batteryModel?.message}>
            <Input id="batteryModel" className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15" {...register("batteryModel")} />
          </Field>

          <Field label="Type" htmlFor="batteryType" error={errors.batteryType?.message}>
            <select
              id="batteryType"
              className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
              {...register("batteryType", { setValueAs: toOptionalString })}
            >
              <option value="">Select type</option>
              {BATTERY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {BATTERY_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Number of batteries" htmlFor="batteryCount" error={errors.batteryCount?.message}>
            <Input
              id="batteryCount"
              type="number"
              inputMode="numeric"
              min="0"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              aria-invalid={!!errors.batteryCount}
              {...register("batteryCount", { valueAsNumber: true })}
            />
          </Field>

          <Field label="Voltage per battery (V)" htmlFor="batteryVoltage" error={errors.batteryVoltage?.message}>
            <Input
              id="batteryVoltage"
              type="number"
              inputMode="numeric"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("batteryVoltage", { setValueAs: toOptionalNumber })}
            />
          </Field>

          <Field label="Capacity per battery (Ah)" htmlFor="batteryCapacityAh" error={errors.batteryCapacityAh?.message}>
            <Input
              id="batteryCapacityAh"
              type="number"
              inputMode="numeric"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              {...register("batteryCapacityAh", { setValueAs: toOptionalNumber })}
            />
          </Field>
        </div>

        {batteryKwh !== null && (
          <p className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-foreground">
            <Battery className="size-4 text-[var(--workspace-highlight)]" aria-hidden="true" />
            Battery storage: {batteryKwh} kWh
          </p>
        )}
      </section>

      {/* ---------------- INSTALLATION ---------------- */}
      <section id="installation" tabIndex={-1} className={`group relative overflow-hidden space-y-5 rounded-2xl border bg-card/80 p-5 shadow-sm transition-[box-shadow,transform] duration-500 ease-out hover:border-primary/25 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:delay-200 motion-safe:duration-500 sm:p-6 ${inDialog ? "scroll-mt-32 sm:scroll-mt-20" : "scroll-mt-40"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-32 rounded-full bg-primary/8 blur-3xl transition-transform duration-700 motion-safe:group-hover:scale-150" />
        <div className="relative flex items-start gap-4 border-b pb-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground transition-transform duration-500 motion-safe:group-hover:rotate-3">
            <CalendarDays className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Installation</h2>
            <p className="mt-1 text-sm text-muted-foreground">Add the installation date and any access notes for the team.</p>
          </div>
        </div>

        <Field label="Installation date" htmlFor="installedAt" error={errors.installedAt?.message}>
          <Input
            id="installedAt"
            type="date"
            className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
            aria-invalid={!!errors.installedAt}
            {...register("installedAt")}
          />
        </Field>

        <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
          <Textarea
            id="notes"
            className="min-h-28 rounded-xl border-border/80 bg-background/65 p-3.5 shadow-none focus-visible:ring-primary/15"
            placeholder="Add anything useful for the maintenance team"
            {...register("notes")}
          />
        </Field>
      </section>

      <datalist id="panel-brand-options">
        {PANEL_BRANDS.map((brand) => <option key={brand} value={brand} />)}
      </datalist>
      <datalist id="inverter-brand-options">
        {INVERTER_BRANDS.map((brand) => <option key={brand} value={brand} />)}
      </datalist>
      <datalist id="battery-brand-options">
        {BATTERY_BRANDS.map((brand) => <option key={brand} value={brand} />)}
      </datalist>

      <Button type="submit" className="h-12 w-full rounded-xl px-6 shadow-sm transition-[box-shadow,transform] duration-300 ease-out hover:shadow-md motion-safe:active:scale-[0.98] motion-reduce:transition-none sm:w-auto" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : system ? "Save changes" : "Save system"}
      </Button>
    </form>
  );
}
