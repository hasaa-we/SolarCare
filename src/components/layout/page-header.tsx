"use client";

import { usePathname } from "next/navigation";
import { Layers3 } from "lucide-react";
import { WorkspaceArt, type WorkspaceArtVariant } from "@/components/layout/workspace-art";
type PageHeaderProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
};

export function PageHeader({ title, description, action }: PageHeaderProps) {
  const pathname = usePathname();
  const section = pathname.split("/")[1];
  const variants: Record<string, WorkspaceArtVariant> = { dashboard: "solar", customers: "network", systems: "inverter", plans: "battery", visits: "schedule", renewals: "battery", team: "network", technician: "inverter" };
  const label = section === "dashboard" ? "Your workspace" : section === "technician" ? "Field workspace" : `${section?.charAt(0).toUpperCase() ?? ""}${section?.slice(1) ?? "Workspace"}`;
  return (
    <div className="group/header relative mb-6 flex min-h-40 flex-col justify-between gap-4 overflow-hidden rounded-3xl border border-border/30 bg-[var(--workspace-hero)] p-5 text-[var(--workspace-hero-text)] shadow-sm sm:flex-row sm:items-center sm:gap-6 sm:p-6">
      <div className="relative flex min-w-0 flex-1 items-center gap-3 sm:gap-6">
        <div className="min-w-0 flex-1">
          <p className="mb-2.5 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--workspace-art)]"><Layers3 className="size-3.5" aria-hidden="true" />{label}</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          {description && <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--workspace-hero-muted)]">{description}</p>}
        </div>
        <div className="w-24 shrink-0 opacity-90 sm:w-28 lg:w-36"><WorkspaceArt variant={variants[section] ?? "solar"} /></div>
      </div>
      {action && <div className="relative flex shrink-0 flex-wrap items-center gap-2 [&_[data-slot=button]]:min-h-11 [&_[data-slot=button]]:rounded-xl [&_[data-variant=default]]:bg-[var(--workspace-cta)] [&_[data-variant=default]]:text-[var(--workspace-ink)] [&_[data-variant=default]]:hover:brightness-105 [&_[data-variant=outline]]:border-[#60665a] [&_[data-variant=outline]]:bg-[#292c25] [&_[data-variant=outline]]:text-[#f8f8f8] [&_[data-variant=outline]]:hover:bg-[#353b2e]">{action}</div>}
    </div>
  );
}
