import type { ReactNode } from "react";
import { Zap, type LucideIcon } from "lucide-react";
import { Label } from "@/components/ui/label";

export const authInputClassName =
  "h-[3.25rem] rounded-xl border-[var(--auth-muted)]/25 bg-[var(--auth-input)] pl-11 pr-4 text-base text-[var(--auth-text)] shadow-none placeholder:text-[var(--auth-muted)]/80 transition-shadow duration-200 hover:border-[var(--auth-muted)]/50 hover:bg-[var(--auth-panel)] focus-visible:border-[var(--auth-focus)] focus-visible:bg-[var(--auth-input)] focus-visible:ring-[3px] focus-visible:ring-[var(--auth-focus)]/20 autofill:transition-none autofill:shadow-[inset_0_0_0_1000px_var(--auth-input)] autofill:[-webkit-text-fill-color:var(--auth-text)] aria-invalid:border-destructive dark:bg-[var(--auth-input)] motion-reduce:transition-none";

export const authSubmitClassName =
  "group/submit relative isolate h-[3.25rem] w-full gap-2.5 overflow-hidden rounded-xl border-[var(--auth-cta-to)]/80 bg-gradient-to-b from-[var(--auth-cta-from)] to-[var(--auth-cta-to)] px-4 text-base font-semibold text-[var(--auth-cta-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_-6px_rgba(93,214,44,0.2)] transition-[box-shadow,filter,translate] duration-300 ease-out hover:brightness-[1.025] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_22px_-9px_rgba(93,214,44,0.3)] motion-safe:hover:-translate-y-0.5 active:translate-y-0 focus-visible:ring-[var(--auth-focus)]/40 disabled:opacity-65 motion-reduce:transition-none before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-[linear-gradient(110deg,transparent_20%,rgba(255,255,255,0.18)_50%,transparent_80%)] before:transition-transform before:duration-700 before:ease-out hover:before:translate-x-full motion-reduce:before:hidden";

export function AuthFormAccent({ variant = "solar" }: { variant?: "solar" | "battery" }) {
  return (
    <div className="group/energy relative mb-3 flex min-h-24 items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[var(--auth-muted)]/15 bg-[var(--auth-panel)] px-4 py-2">
      <div className="relative min-w-0 max-w-48">
        <p className="text-sm font-semibold tracking-tight text-[var(--auth-text)]">{variant === "battery" ? "Good energy. A fresh start." : "A little more care. A lot less chaos."}</p>
        <span aria-hidden="true" className="mt-3 block h-0.5 w-8 rounded-full bg-[var(--auth-accent)]/45 transition-[width] duration-500 group-hover/energy:w-14 motion-reduce:transition-none" />
      </div>
      {variant === "battery" ? <AuthBatteryIllustration /> : <div aria-hidden="true" className="pointer-events-none relative h-24 w-28 shrink-0">
        <div className="absolute inset-x-0 bottom-4 h-8 rounded-[50%] bg-[var(--auth-accent)]/10 blur-lg" />
        <div className="absolute left-1/2 top-1/2 size-28 -translate-x-1/2 -translate-y-1/2 -rotate-12 scale-y-50">
          <div className="absolute inset-0 rounded-full border border-[var(--auth-accent)]/20" />
          <div className="absolute inset-0 motion-safe:animate-spin motion-safe:[animation-duration:14s]">
            <span className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--auth-accent)] shadow-[0_0_10px_2px_var(--auth-accent)]" />
            <span className="absolute bottom-0 left-1/2 size-1 -translate-x-1/2 rounded-full bg-[var(--auth-accent)]/40" />
          </div>
        </div>
        <div className="absolute inset-x-3 top-7 h-12 -rotate-12 -skew-x-12 rounded-md border border-[var(--auth-accent)]/50 bg-[var(--auth-card)] p-1 shadow-[0_5px_0_-1px_var(--auth-icon-bg)] transition-transform duration-700 ease-out motion-safe:group-hover/energy:-translate-y-1 motion-reduce:transition-none">
          <div className="relative grid h-full grid-cols-3 grid-rows-2 gap-0.5 overflow-hidden rounded-sm bg-[var(--auth-muted)]/20 p-0.5">
            {Array.from({ length: 6 }, (_, index) => <span key={index} className="rounded-[1px] border border-[var(--auth-accent)]/15 bg-[var(--auth-input)]" />)}
            <div className="absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2">
              <div className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_0deg,transparent_240deg,var(--auth-accent)_320deg,transparent_360deg)] opacity-25 motion-safe:animate-spin motion-safe:[animation-duration:8s]" />
            </div>
          </div>
        </div>
      </div>}
    </div>
  );
}

function AuthBatteryIllustration() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative h-24 w-28 shrink-0">
      <div className="absolute inset-x-2 bottom-2 h-6 rounded-[50%] bg-[var(--auth-accent)]/10 blur-lg motion-safe:animate-pulse motion-safe:[animation-duration:6s]" />
      <div className="absolute left-1 top-1/2 h-5 w-10 rounded-l-xl border-y border-l border-dashed border-[var(--auth-accent)]/30">
        <span className="absolute -left-0.5 top-1/2 size-1 -translate-y-1/2 rounded-full bg-[var(--auth-accent)] motion-safe:animate-pulse motion-safe:[animation-duration:3s]" />
      </div>
      <div className="absolute right-1 top-6 h-6 w-9 rounded-r-xl border-y border-r border-dashed border-[var(--auth-accent)]/30">
        <span className="absolute -right-0.5 top-1/2 size-1 -translate-y-1/2 rounded-full bg-[var(--auth-accent)] motion-safe:animate-pulse motion-safe:[animation-delay:-1.5s] motion-safe:[animation-duration:3s]" />
      </div>
      <div className="absolute left-1/2 top-4 h-16 w-12 -translate-x-1/2 -rotate-6 rounded-xl border border-[var(--auth-accent)]/50 bg-[var(--auth-card)] p-1.5 shadow-[4px_4px_0_-1px_var(--auth-icon-bg)] transition-transform duration-700 ease-out motion-safe:group-hover/energy:-translate-y-1 motion-safe:group-hover/energy:rotate-0 motion-reduce:transition-none">
        <span className="absolute -top-1 left-1/2 h-1 w-4 -translate-x-1/2 rounded-t-sm bg-[var(--auth-accent)]/60" />
        <div className="grid h-full grid-rows-3 gap-1 overflow-hidden rounded-md border border-[var(--auth-accent)]/15 bg-[var(--auth-input)] p-1">
          <span className="rounded-sm bg-[var(--auth-accent)]/45 motion-safe:animate-pulse motion-safe:[animation-delay:-3.2s] motion-safe:[animation-duration:4.8s]" />
          <span className="rounded-sm bg-[var(--auth-accent)]/60 motion-safe:animate-pulse motion-safe:[animation-delay:-1.6s] motion-safe:[animation-duration:4.8s]" />
          <span className="rounded-sm bg-[var(--auth-accent)]/80 motion-safe:animate-pulse motion-safe:[animation-duration:4.8s]" />
        </div>
        <div className="absolute -bottom-1 -right-3 flex size-6 items-center justify-center rounded-full border border-[var(--auth-accent)]/40 bg-[var(--auth-panel)] text-[var(--auth-accent)] shadow-sm">
          <Zap className="size-3.5 motion-safe:animate-pulse motion-safe:[animation-duration:3s]" strokeWidth={1.6} />
        </div>
      </div>
    </div>
  );
}

export function AuthField({
  id,
  label,
  icon: Icon,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="group/field min-w-0 space-y-2">
      <Label htmlFor={id} className="text-[13px] font-medium text-[var(--auth-text)] group-focus-within/field:text-[var(--auth-accent)]">{label}</Label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-4 top-[1.625rem] z-10 size-4 -translate-y-1/2 text-[var(--auth-muted)] group-focus-within/field:text-[var(--auth-accent)]" strokeWidth={1.7} aria-hidden="true" />
        {children}
      </div>
      {hint && <p id={`${id}-hint`} className="text-xs leading-5 text-[var(--auth-muted)]">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-sm leading-5 text-destructive">{error}</p>}
    </div>
  );
}
