"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, ClipboardCheck, ArrowRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteVisitRecord, type VisitDto } from "@/lib/visits-api";
import { formatDate, isOverdue, VISIT_STATUS_BADGE, VISIT_STATUS_LABELS } from "@/lib/visits";

export function VisitGroups({ visits, onDeleted }: { visits: VisitDto[]; onDeleted?: (id: string) => void }) {
  const instanceId = useId();
  const [openCustomers, setOpenCustomers] = useState<Set<string>>(new Set());
  const [selectedDelete, setSelectedDelete] = useState<VisitDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const customers: Array<{ id: string; name: string; systems: Array<{ id: string; plan: string; visits: VisitDto[] }> }> = [];
  for (const visit of visits) {
    let customer = customers.find((entry) => entry.id === visit.customerId);
    if (!customer) {
      customer = { id: visit.customerId, name: visit.customerName, systems: [] };
      customers.push(customer);
    }
    let system = customer.systems.find((entry) => entry.id === visit.subscriptionId);
    if (!system) {
      system = { id: visit.subscriptionId, plan: visit.planName, visits: [] };
      customer.systems.push(system);
    }
    system.visits.push(visit);
  }

  function toggleCustomer(id: string) {
    setOpenCustomers((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function removeLog() {
    if (!selectedDelete || !onDeleted) return;
    setDeleting(true);
    try {
      const result = await deleteVisitRecord(selectedDelete.id);
      if (!result.ok) return toast.error(result.message);
      onDeleted(selectedDelete.id);
      setSelectedDelete(null);
      toast.success("Visit removed from logs");
    } finally { setDeleting(false); }
  }

  return (
    <div className="space-y-3">
      {customers.map((customer) => {
        const open = openCustomers.has(customer.id);
        const count = customer.systems.reduce((sum, system) => sum + system.visits.length, 0);
        return (
          <Card key={customer.id} className="min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-sm ring-0 transition-shadow duration-300 hover:shadow-md">
            <CardContent className="p-0">
              <button type="button" aria-expanded={open} aria-controls={`${instanceId}-${customer.id}`} onClick={() => toggleCustomer(customer.id)} className="group flex min-h-20 w-full items-center gap-3 p-4 text-left transition-colors duration-300 hover:bg-muted/35 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ClipboardCheck className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1 truncate font-semibold">{customer.name}</span>
                <Badge variant="secondary" className="shrink-0 rounded-full tabular-nums">{count}</Badge>
                <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              <div id={`${instanceId}-${customer.id}`} inert={!open} aria-hidden={!open} className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                <div className="min-h-0 overflow-hidden">
                  <div className="space-y-5 border-t bg-muted/15 p-3 sm:p-4">
                    {customer.systems.map((system, index) => (
                      <section key={system.id} className="min-w-0 space-y-2">
                        <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">System {index + 1} · {system.plan}</p>
                        <div className="grid gap-2 lg:grid-cols-2">
                          {system.visits.map((visit) => (
                            <div key={visit.id} className="min-w-0 rounded-xl border bg-card p-3.5 sm:p-4">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <p className="font-semibold">Visit {visit.sequenceNumber} of {visit.totalVisits}</p>
                                <Badge variant={VISIT_STATUS_BADGE[visit.status]}>{VISIT_STATUS_LABELS[visit.status]}</Badge>
                              </div>
                              <p className={`mt-2 inline-flex items-center gap-1.5 text-sm ${isOverdue(visit.dueDate, visit.status) ? "text-destructive" : "text-muted-foreground"}`}><CalendarDays className="size-4" aria-hidden="true" />Due {formatDate(visit.dueDate)}</p>
                              {visit.status === "COMPLETED" && visit.summary && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{visit.summary}</p>}
                              <div className="mt-3 flex flex-col gap-2 border-t pt-3 sm:flex-row">
                                <Button asChild variant="outline" className="h-12 flex-1 justify-between"><Link href={`/technician/visits/${visit.id}`}>{visit.status === "COMPLETED" ? "Open log" : "Open visit"}<ArrowRight className="size-4" aria-hidden="true" /></Link></Button>
                                {onDeleted && <Button type="button" variant="outline" className="h-12 text-destructive hover:text-destructive" onClick={() => setSelectedDelete(visit)}><Trash2 className="size-4" aria-hidden="true" />Remove log</Button>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
      <Dialog open={selectedDelete !== null} onOpenChange={(open) => { if (!open && !deleting) setSelectedDelete(null); }}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-sm">
          <DialogHeader><DialogTitle>Remove this visit log?</DialogTitle><DialogDescription>This hides the visit from your logs while preserving the business record and visit sequence. Logs with a customer report cannot be removed.</DialogDescription></DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" className="h-12" disabled={deleting} onClick={() => setSelectedDelete(null)}>Keep log</Button><Button type="button" variant="destructive" className="h-12" disabled={deleting} onClick={removeLog}>{deleting ? "Removing..." : "Remove log"}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
