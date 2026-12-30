"use client";

import { CalendarDays, Clock3, UserRound } from "lucide-react";
import { ReportDialog } from "@/components/dashboard/reports/report-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { selectClassName } from "@/components/forms/field";
import type { TechnicianDto } from "@/lib/technicians-api";
import type { VisitDto } from "@/lib/visits-api";
import {
  VISIT_STATUS_BADGE,
  VISIT_STATUS_LABELS,
  canAssign,
  formatDate,
  isOverdue,
} from "@/lib/visits";

type Props = {
  visit: VisitDto;
  technicians: TechnicianDto[];
  onAssign: (visitId: string, technicianId: string) => void;
  hideCustomer?: boolean;
};

export function VisitCard({ visit, technicians, onAssign, hideCustomer = false }: Props) {
  const overdue = isOverdue(visit.dueDate, visit.status);

  return (
    <Card className={`group min-w-0 overflow-hidden rounded-2xl border bg-card transition-[box-shadow,transform] duration-300 motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none hover:shadow-md ${overdue ? "border-destructive/35" : "hover:border-primary/25"}`}>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${overdue ? "bg-destructive/10 text-destructive" : "bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"}`}><CalendarDays className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0">
            <p className="truncate font-semibold">{hideCustomer ? `Visit ${visit.sequenceNumber} of ${visit.totalVisits}` : visit.customerName}</p>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground sm:text-sm">
              {hideCustomer ? visit.planName : `${visit.planName}, visit ${visit.sequenceNumber} of ${visit.totalVisits}`}
            </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <Badge variant={VISIT_STATUS_BADGE[visit.status]}>{VISIT_STATUS_LABELS[visit.status]}</Badge>
            {overdue && <Badge variant="destructive" className="gap-1"><Clock3 className="size-3" aria-hidden="true" />Overdue</Badge>}
          </div>
        </div>

        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${overdue ? "border-destructive/25 bg-destructive/5 font-medium text-destructive" : "bg-muted/30 text-muted-foreground"}`}><CalendarDays className="size-4 shrink-0" aria-hidden="true" />Due {formatDate(visit.dueDate)}</div>

        {canAssign(visit.status) ? (
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground"><span className="inline-flex items-center gap-1.5"><UserRound className="size-3.5" aria-hidden="true" />Technician</span><select aria-label={`Technician for ${visit.customerName}, visit ${visit.sequenceNumber}`} className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`} value={visit.technicianId ?? ""} onChange={(event) => onAssign(visit.id, event.target.value)}><option value="">{visit.status === "ASSIGNED" ? "Unassign technician" : "Assign a technician"}</option>{technicians.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}</select></label>
        ) : (
          <p className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-muted/30 px-3 text-sm text-muted-foreground"><UserRound className="size-4 text-primary" aria-hidden="true" />Technician: {visit.technicianName ?? "none"}</p>
        )}
        {visit.status === "COMPLETED" && <ReportDialog visit={visit} />}
      </CardContent>
    </Card>
  );
}
