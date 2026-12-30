"use client";

import { useEffect, useState } from "react";
import { CalendarDays, ChevronDown, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { VisitCard } from "@/components/dashboard/visits/visit-card";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listTechnicians, type TechnicianDto } from "@/lib/technicians-api";
import { assignVisit, listVisits, unassignVisit, type VisitDto } from "@/lib/visits-api";
import { isOverdue, VISIT_STATUS_LABELS, type VisitStatus } from "@/lib/visits";

type Filter = VisitStatus | "ALL";
const FILTERS: Filter[] = ["ALL", "SCHEDULED", "ASSIGNED", "IN_PROGRESS", "COMPLETED"];

export function VisitList() {
  const [visits, setVisits] = useState<VisitDto[] | null>(null); // null = still loading
  const [technicians, setTechnicians] = useState<TechnicianDto[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    listVisits().then(setVisits);
    listTechnicians().then(setTechnicians);
  }, []);

  async function handleAssign(visitId: string, technicianId: string) {
    const result = technicianId ? await assignVisit(visitId, technicianId) : await unassignVisit(visitId);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setVisits((current) => current?.map((v) => (v.id === visitId ? result.data : v)) ?? current);
    toast.success(technicianId ? "Technician assigned" : "Visit returned to scheduled");
  }

  if (visits === null) {
    return (
      <div role="status" aria-label="Loading visits">
        <span className="sr-only">Loading visits...</span>
        <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => <div key={index} className="h-28 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />)}
        </div>
      </div>
    );
  }

  if (visits.length === 0) {
    return <EmptyState title="No visits yet." description="Sell a plan to a system to create its visits." />;
  }

  const shown = filter === "ALL" ? visits : visits.filter((v) => v.status === filter);
  const systemGroups = shown.reduce<Array<{ id: string; customerId: string; customerName: string; planName: string; visits: VisitDto[] }>>(
    (all, visit) => {
      // A subscription belongs to one solar system. Grouping by it keeps two systems
      // owned by the same customer separate, even if both use the same plan name.
      const id = visit.subscriptionId;
      const current = all.find((group) => group.id === id);
      if (current) current.visits.push(visit);
      else all.push({ id, customerId: visit.customerId, customerName: visit.customerName, planName: visit.planName, visits: [visit] });
      return all;
    },
    [],
  );

  const systemNumberBySubscription = new Map<string, number>();
  const systemCountByCustomer = new Map<string, number>();
  systemGroups.forEach((group) => {
    const nextNumber = (systemCountByCustomer.get(group.customerId) ?? 0) + 1;
    systemCountByCustomer.set(group.customerId, nextNumber);
    systemNumberBySubscription.set(group.id, nextNumber);
  });

  const customerGroups = systemGroups.reduce<Array<{ id: string; customerName: string; systems: typeof systemGroups }>>(
    (all, system) => {
      const current = all.find((group) => group.id === system.customerId);
      if (current) current.systems.push(system);
      else all.push({ id: system.customerId, customerName: system.customerName, systems: [system] });
      return all;
    },
    [],
  );

  function toggleGroup(id: string) {
    setOpenGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="min-w-0 space-y-5">
      <div className="max-w-full overflow-x-auto overscroll-x-contain rounded-2xl border border-border/70 bg-card p-1.5 [scrollbar-width:thin]">
        <div className="flex w-max min-w-full gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? "default" : "outline"}
            className="h-11 shrink-0 rounded-xl px-4 transition-[box-shadow,transform] duration-200 motion-safe:active:scale-[0.98] motion-reduce:transition-none"
            onClick={() => setFilter(f)}
          >
            {f === "ALL" ? "All" : VISIT_STATUS_LABELS[f]}
          </Button>
        ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState title="No visits with this status." />
      ) : (
        <div className="space-y-4">
          {customerGroups.map((customer) => {
            const isOpen = openGroups.has(customer.id);
            const totalVisits = customer.systems.reduce((total, system) => total + system.visits.length, 0);
            const overdueCount = customer.systems.flatMap((system) => system.visits).filter((visit) => isOverdue(visit.dueDate, visit.status)).length;
            return (
              <Card key={customer.id} className="overflow-hidden rounded-3xl border border-border/80 bg-card transition-shadow duration-300 hover:border-primary/25 hover:shadow-sm">
                <CardContent className="p-0">
                  <button type="button" aria-expanded={isOpen} onClick={() => toggleGroup(customer.id)} className="group/visit flex min-h-24 w-full items-center gap-3 p-4 sm:p-5 text-left transition-shadow duration-300 hover:bg-muted/35 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"><ClipboardList className="size-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{customer.customerName}</span><span className="mt-0.5 block truncate text-sm text-muted-foreground">{customer.systems.length} {customer.systems.length === 1 ? "system" : "systems"} · {totalVisits} visits</span></span>
                    <span className="flex shrink-0 items-center gap-2">{overdueCount > 0 && <span className="hidden text-xs font-medium text-destructive sm:inline">{overdueCount} overdue</span>}<ChevronDown className={`size-5 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" /></span>
                  </button>
                  <div inert={!isOpen} aria-hidden={!isOpen} className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <div className="min-h-0 overflow-hidden">
                      <div className="space-y-6 border-t bg-muted/20 p-3">{customer.systems.map((system) => { const systemNumber = systemNumberBySubscription.get(system.id) ?? 1; return <section key={system.id}><div className="mb-3 flex flex-wrap items-center gap-2 px-1"><CalendarDays className="size-4 text-primary" aria-hidden="true" /><p className="text-sm font-semibold">System {systemNumber}</p><span className="text-xs text-muted-foreground sm:text-sm">/ {system.planName} · {system.visits.length} visits</span></div><div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{system.visits.map((visit) => <VisitCard key={visit.id} visit={visit} technicians={technicians} onAssign={handleAssign} hideCustomer />)}</div></section>; })}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
