"use client";

import { useState } from "react";
import { CalendarCheck, ClipboardList, FileText, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

const stages = [
  { label: "Plans", icon: ClipboardList, eyebrow: "Care that continues", title: "Care that keeps going.", description: "Set a schedule for each system and build a lasting service relationship." },
  { label: "Visits", icon: CalendarCheck, eyebrow: "Keep visits on track", title: "Give your team a clear next step.", description: "Schedule visits and give technicians a checklist they can use on their phones." },
  { label: "Reports", icon: FileText, eyebrow: "Share the work", title: "Make every visit count.", description: "Give homeowners a clear, secure report of the care their system received." },
];

export default function CareWorkflow() {
  const [selected, setSelected] = useState(0);
  const active = stages[selected];
  const ActiveIcon = active.icon;

  return (
    <div className="relative mx-auto w-full max-w-[31rem] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-1000" aria-label="SolarCare connects maintenance plans, visits, and reports">
      <div className="care-card relative isolate overflow-hidden rounded-[2rem] border border-border bg-card px-5 pb-6 pt-5 text-card-foreground sm:px-8 sm:pb-8 sm:pt-7">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_10%,rgba(93,214,44,0.10),transparent_60%)]" />
        <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:text-[11px]">
          <span className="inline-flex items-center gap-2"><Sparkles className="size-3.5 text-primary" aria-hidden="true" /> A little more care</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-1.5 rounded-full bg-primary" /> All connected</span>
        </div>

        <div className="relative mx-auto mt-3 h-60 w-full max-w-80 sm:h-64">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-2 size-44 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(93,214,44,0.12),transparent_70%)]" />
            <div className="absolute left-1/2 top-8 h-32 w-60 -translate-x-1/2 -rotate-12 rounded-[50%] border border-primary/15">
              <div className="care-orbit absolute inset-0 rounded-[50%]">
                <span className="absolute left-1/2 top-0 size-1.5 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_10px_rgba(93,214,44,0.35)]" />
              </div>
            </div>
            <svg viewBox="0 0 320 256" fill="none" className="absolute inset-0 h-full w-full text-primary">
              <path d="M160 106V136Q160 146 172 146H242Q254 146 254 160V196" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
              <path className="care-energy" d="M160 106V136Q160 146 172 146H242Q254 146 254 160V196" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 16" />
            </svg>
          </div>

          <div className="care-float absolute left-1/2 top-7 z-10 -ml-11">
            <ThemeToggle className="care-orb size-22 border-[#5dd62c]/30 bg-[#5dd62c] text-[#17300d] shadow-[0_8px_32px_-10px_rgba(51,116,24,0.35)] hover:bg-[#76e34b] dark:border-[#d8e9cf]/40 dark:bg-[#e5efdf] dark:text-[#273621] dark:hover:bg-[#f1f6ee] [&_svg]:size-10" />
          </div>

          <div aria-hidden="true" className="pointer-events-none absolute bottom-5 left-1/2 -ml-24 h-24 w-44 -rotate-6 -skew-x-12 sm:w-48">
            <div className="care-panel relative h-full rounded-xl border border-[#596950] bg-[#171c15] p-1.5 shadow-[0_8px_0_-2px_#283224,0_16px_24px_-12px_rgba(0,0,0,0.25)]">
              <div className="relative grid h-full grid-cols-3 grid-rows-2 gap-1 overflow-hidden rounded-md bg-[#43583a] p-px">
                {Array.from({ length: 6 }, (_, index) => <span key={index} className="care-cell rounded-[3px] bg-[#1c2a17]" style={{ animationDelay: `${index * -0.55}s` }} />)}
                <span className="care-shine absolute -inset-y-12 w-14 -rotate-12 bg-[linear-gradient(90deg,transparent,rgba(172,238,143,0.18),transparent)]" />
              </div>
            </div>
          </div>
          <div key={selected} aria-hidden="true" className="absolute bottom-8 right-1 flex size-13 items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-lg shadow-black/5 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-500 sm:right-2">
            <ActiveIcon className="size-6" strokeWidth={1.5} />
          </div>
        </div>

        <p className="mt-2 text-center text-xs text-muted-foreground">
          <span className="dark:hidden">Tap the sun to try dark mode</span>
          <span className="hidden dark:inline">Tap the moon to try light mode</span>
        </p>
        <div className="relative mt-5 min-h-32 text-center sm:min-h-28" aria-live="polite" aria-atomic="true">
          <div key={selected} className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">{active.eyebrow}</p>
            <h2 className="mx-auto mt-3 max-w-sm text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{active.title}</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{active.description}</p>
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2 sm:gap-3" role="group" aria-label="Explore the maintenance workflow">
          {stages.map(({ label, icon: Icon }, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
              className={`min-h-20 cursor-pointer rounded-2xl border px-2 py-3 text-center transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:hover:-translate-y-1 motion-safe:active:scale-[0.97] motion-reduce:transition-none sm:px-4 ${selected === index ? "border-[#5dd62c] bg-[#5dd62c] text-[#0f0f0f] shadow-[0_4px_16px_-8px_rgba(51,116,24,0.4)]" : "border-border bg-background text-muted-foreground hover:border-primary/35 hover:bg-accent hover:text-foreground"}`}
            >
              <Icon className="mx-auto size-5" strokeWidth={1.7} aria-hidden="true" />
              <span className="mt-2 block text-xs font-semibold sm:text-sm">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
