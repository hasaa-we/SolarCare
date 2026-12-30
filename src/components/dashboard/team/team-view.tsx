"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Mail, UserRound, Users, Wrench } from "lucide-react";
import { AddTechnicianDialog } from "@/components/dashboard/team/add-technician-dialog";
import { TechnicianActions } from "@/components/dashboard/team/technician-actions";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listTechnicians, type TechnicianDto } from "@/lib/technicians-api";

export function TeamView() {
  const [team, setTeam] = useState<TechnicianDto[] | null>(null); // null = still loading

  const load = useCallback(() => {
    listTechnicians().then(setTeam);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Team"
        description="The technicians who do your maintenance visits."
        action={<AddTechnicianDialog onAdded={load} />}
      />

      {team === null && (
        <div role="status" aria-label="Loading team">
          <span className="sr-only">Loading team...</span>
          <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-52 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
            ))}
          </div>
        </div>
      )}

      {team?.length === 0 && (
        <EmptyState icon={Wrench} title="No technicians yet." description="Add the first technician." />
      )}

      {team && team.length > 0 && (
        <section className="space-y-4" aria-label="Team members">
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4 text-[var(--workspace-highlight)]" aria-hidden="true" /><p><span className="font-semibold tabular-nums text-foreground">{team.length}</span> {team.length === 1 ? "technician" : "technicians"} in your workspace</p><span className="ml-2 h-px flex-1 bg-border" aria-hidden="true" /></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {team.map((technician) => (
            <Card key={technician.id} className="group min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm transition-[box-shadow,transform] duration-300 ease-out hover:border-primary/25 hover:shadow-md motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--workspace-highlight-border)] bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-500 motion-safe:group-hover:-rotate-6 motion-reduce:transition-none"><UserRound className="size-5" strokeWidth={1.6} aria-hidden="true" /></span>
                  <Badge variant="secondary" className="gap-1.5 rounded-full px-2.5 py-1 text-[11px]"><Wrench className="size-3" aria-hidden="true" />Technician</Badge>
                </div>
                <div className="min-w-0"><p className="break-words text-lg font-semibold tracking-tight">{technician.name}</p><p className="mt-1 text-xs text-muted-foreground">Field team</p></div>
                <a href={`mailto:${technician.email}`} className="flex min-h-11 items-center gap-2 rounded-xl border bg-muted/25 px-3 text-sm text-muted-foreground hover:border-primary/30 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  <Mail className="size-4 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{technician.email}</span><ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
                <TechnicianActions technician={technician} onChanged={load} />
              </CardContent>
            </Card>
          ))}
        </div>
        </section>
      )}
    </>
  );
}
