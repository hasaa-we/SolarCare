"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, ClipboardList, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SellPlanDialog } from "@/components/dashboard/subscriptions/sell-plan-dialog";
import { listSubscriptions, removeSoldPlan, type SubscriptionDto } from "@/lib/subscriptions-api";
import { findActiveSubscription } from "@/lib/subscriptions";
import type { SystemDto } from "@/lib/systems-api";
import { formatDate } from "@/lib/visits";

// One system's maintenance plan: the active plan, or "No plan" with a sell button.
// It is placed inside SystemCard (see TASK-7).
export function SystemPlanSection({ system }: { system: SystemDto }) {
  const [subscriptions, setSubscriptions] = useState<SubscriptionDto[] | null>(null); // null = loading
  const [removing, setRemoving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const load = useCallback(() => {
    listSubscriptions(system.id).then(setSubscriptions);
  }, [system.id]);

  useEffect(() => {
    load();
  }, [load]);

  if (subscriptions === null) {
    return <div className="h-20 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" aria-hidden="true" />;
  }

  const active = findActiveSubscription(subscriptions);

  async function removePlan() {
    if (!active) return;
    setRemoving(true);
    try {
      const result = await removeSoldPlan(active.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setConfirmOpen(false);
      load();
      toast.success("Plan and unassigned visits removed");
    } finally {
      setRemoving(false);
    }
  }

  if (active) {
    return (
      <section className="flex flex-col gap-3 rounded-2xl border bg-muted/30 p-3.5 transition-shadow duration-300 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]">
            <ClipboardList className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">{active.planName}</p>
              <Badge variant="secondary" className="h-5 px-2 text-[11px]">Active plan</Badge>
            </div>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarClock className="size-3.5" aria-hidden="true" />Until {formatDate(active.endDate)}</p>
          </div>
        </div>
        <Dialog open={confirmOpen} onOpenChange={(open) => { if (!removing) setConfirmOpen(open); }}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" className="h-11 w-full shrink-0 rounded-xl text-destructive hover:text-destructive sm:w-auto">
              <Trash2 className="size-4" aria-hidden="true" />Remove plan
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Remove {active.planName}?</DialogTitle>
              <DialogDescription>
                This permanently removes the plan sale and its scheduled visits from this system, Visits, and Renewals. If any visit has a technician assigned or work has started, removal is blocked.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" className="h-11" disabled={removing} onClick={() => setConfirmOpen(false)}>Keep plan</Button>
              <Button type="button" variant="destructive" className="h-11" disabled={removing} onClick={removePlan}>{removing ? "Removing..." : "Remove plan"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-dashed bg-muted/20 p-3.5 xl:flex-row xl:items-center xl:justify-between">
      <div>
        <p className="text-sm font-semibold">No maintenance plan</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Sell a plan to create scheduled visits.</p>
      </div>
      <SellPlanDialog system={system} onSold={load} />
    </section>
  );
}
