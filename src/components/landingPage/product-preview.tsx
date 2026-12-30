"use client";

import { useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  FileText,
  PanelTop,
  Send,
} from "lucide-react";

const views = [
  {
    label: "System",
    icon: PanelTop,
    eyebrow: "A complete record",
    title: "Every system, ready when your team needs it.",
    description:
      "Keep the panels, inverter, batteries and customer details together from the first installation.",
  },
  {
    label: "Visit",
    icon: CalendarCheck,
    eyebrow: "A clear next visit",
    title: "Turn a care plan into work your team can complete.",
    description:
      "SolarCare creates the visit and gives the technician a focused checklist for the rooftop.",
  },
  {
    label: "Report",
    icon: FileText,
    eyebrow: "A clear customer update",
    title: "Finish the work with a report homeowners can open.",
    description:
      "Share the completed checklist, findings and recommendations through a secure link.",
  },
] as const;

export default function ProductPreview() {
  const [selected, setSelected] = useState(0);
  const active = views[selected];
  const ActiveIcon = active.icon;
  const step = String(selected + 1).padStart(2, "0");

  return (
    <section className="overflow-hidden border-y border-border bg-muted/25 px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:items-center lg:gap-20">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--landing-label)]">
            Built around the visit
          </p>
          <h2 className="mt-4 max-w-xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            From a new installation to a report worth sharing.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
            One calm workspace for the information that matters before, during and after every maintenance visit.
          </p>

          <div className="mt-8">
            <p className="mb-3 text-xs font-medium text-muted-foreground">
              Choose a step to explore
            </p>
            <div className="grid gap-2" role="tablist" aria-label="Explore SolarCare workflow details">
            {views.map(({ label, icon: Icon }, index) => (
              <button
                key={label}
                id={`product-preview-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={selected === index}
                aria-controls={`product-preview-panel-${index}`}
                onClick={() => setSelected(index)}
                className={`group flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold transition-[background-color,color,box-shadow,transform] duration-500 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:hover:translate-x-1 ${
                  selected === index
                    ? "landing-preview-active shadow-sm shadow-[#0f0f0f]/5"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-500 ${selected === index ? "landing-preview-active-icon shadow-sm" : "bg-muted text-muted-foreground group-hover:bg-background"}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex-1">{label}</span>
                <span className={`text-xs font-medium tabular-nums transition-opacity duration-300 ${selected === index ? "opacity-100" : "opacity-0"}`}>0{index + 1}</span>
              </button>
            ))}
            </div>
          </div>
        </div>

        <div
          id={`product-preview-panel-${selected}`}
          role="tabpanel"
          aria-labelledby={`product-preview-tab-${selected}`}
          className="relative overflow-hidden rounded-[2rem] border p-3 shadow-xl transition-[background-color,border-color,box-shadow] duration-700 sm:p-5 border-border bg-muted shadow-[#0f0f0f]/20"
        >
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full blur-3xl transition-colors duration-700 bg-accent" />
          <div className="relative rounded-[1.45rem] border p-5 sm:p-7 border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                  <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Step {step} · {active.eyebrow}</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">Haddad residence</p>
                </div>
              </div>
              <span className="rounded-full px-3 py-1 text-xs font-semibold bg-accent text-accent-foreground">Active plan</span>
            </div>

            <div key={selected} className="mt-7 rounded-2xl border p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 sm:p-5 border-border bg-background">
              {selected === 0 && <SystemPreview />}
              {selected === 1 && <VisitPreview />}
              {selected === 2 && <ReportPreview />}
            </div>

            <div className="mt-5 border-t pt-5 border-border">
              <h3 className="text-xl font-semibold tracking-tight sm:text-2xl text-foreground">{active.title}</h3>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{active.description}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SystemPreview() {
  const detailClass = "text-foreground";
  const labelClass = "text-muted-foreground";
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        ["Panels", "12 × 550 W", PanelTop],
        ["Inverter", "8 kW hybrid", ClipboardList],
        ["Battery", "10 kWh", CheckCircle2],
      ].map(([label, value, Icon]) => {
        const ItemIcon = Icon as typeof PanelTop;
        return (
          <div
            key={label as string}
            className="rounded-xl p-3 transition-transform duration-300 motion-safe:hover:-translate-y-0.5 bg-muted"
          >
            <ItemIcon className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className={`mt-4 text-xs ${labelClass}`}>{label as string}</p>
            <p className={`mt-1 text-sm font-semibold ${detailClass}`}>{value as string}</p>
          </div>
        );
      })}
    </div>
  );
}

function VisitPreview() {
  const rowClass = "border-border text-foreground";
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">
            Next visit
          </p>
          <p className="mt-1 text-lg font-semibold text-foreground">
            18 November · 10:00 AM
          </p>
        </div>
        <CalendarCheck className="h-8 w-8 text-primary" aria-hidden="true" />
      </div>
      <div className="mt-5 space-y-3">
        {["Inspect panel condition", "Check battery connections", "Upload rooftop photos"].map((item, index) => (
          <div key={item} className={`flex items-center gap-3 border-t pt-3 text-sm ${rowClass}`}>
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-primary">
              {index + 1}
            </span>
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportPreview() {
  return (
    <div>
      <div className="flex items-center gap-3 rounded-xl p-3 bg-muted">
        <CheckCircle2 className="h-8 w-8 text-primary" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-foreground">Visit completed</p>
          <p className="mt-0.5 text-xs text-muted-foreground">All findings saved to the report</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-dashed p-4 border-input">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Customer report</p>
        <p className="mt-2 text-sm text-muted-foreground">Checklist, notes and recommendations in one secure link.</p>
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
          <Send className="h-4 w-4" aria-hidden="true" /> Ready to share
        </span>
      </div>
    </div>
  );
}
