"use client";

import { CalendarCheck, ChevronRight, CircleDollarSign, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PlanForm } from "@/components/dashboard/plans/plan-form";
import { deletePlan } from "@/lib/plans-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { describePlan, formatPrice, visitsInPlan } from "@/lib/plans";
import type { PlanDto } from "@/lib/plans-api";

export function PlanCard({ plan, onChanged }: { plan: PlanDto; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const visits = visitsInPlan(plan.intervalMonths, plan.durationMonths);
  const isRecommended = plan.intervalMonths <= 3;

  return (
    <Card className="group relative h-full min-w-0 overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm ring-0 transition-[box-shadow,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg motion-reduce:transition-none">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/[0.055] to-transparent opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100" aria-hidden="true" />
      <CardHeader className="relative gap-4">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--workspace-highlight-border)] bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-500 motion-safe:group-hover:-rotate-3 motion-reduce:transition-none"><CalendarCheck className="size-6" strokeWidth={1.5} aria-hidden="true" /></span>
          {isRecommended && <Badge className="max-w-full gap-1 rounded-full bg-[var(--workspace-highlight-surface)] px-2.5 py-1 text-[var(--workspace-highlight)]"><Sparkles className="size-3" aria-hidden="true" />Regular care</Badge>}
        </div>
        <CardTitle className="break-words text-xl font-semibold tracking-tight">
          <h2>{plan.name}</h2>
        </CardTitle>
        <p className="text-sm leading-6 text-muted-foreground">
          {describePlan(plan.intervalMonths, plan.durationMonths)}
        </p>
      </CardHeader>
      <CardContent className="relative flex flex-1 flex-col items-start gap-4">
        <p className="max-w-full break-words text-4xl font-semibold tracking-tight tabular-nums">
          {formatPrice(plan.price, plan.currency)}
        </p>
        <div className="flex w-full items-center justify-between rounded-xl border bg-muted/30 px-3 py-2.5 text-sm transition-transform duration-500 ease-out group-hover:border-primary/15 group-hover:bg-primary/[0.045]">
          <span className="inline-flex items-center gap-2 text-muted-foreground"><CalendarCheck className="size-4 text-primary" aria-hidden="true" />{visits} {visits === 1 ? "visit" : "visits"} included</span>
          <Badge variant="secondary" className="px-2 py-0.5">{plan.intervalMonths} mo.</Badge>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button type="button" variant="ghost" className="group/details mt-auto h-12 w-full justify-between rounded-xl border bg-muted/40 px-3 text-foreground transition-[box-shadow,transform] duration-300 ease-out hover:bg-muted hover:text-foreground hover:shadow-sm motion-safe:active:scale-[0.98] motion-reduce:transition-none">
              View plan details <ChevronRight className="size-4 transition-transform duration-300 ease-out group-hover/details:translate-x-1" aria-hidden="true" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl p-5 sm:max-w-md sm:p-6">
            <DialogHeader className="pr-10">
              <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"><CalendarCheck className="size-5" aria-hidden="true" /></div>
              <DialogTitle>{plan.name}</DialogTitle>
              <DialogDescription>{describePlan(plan.intervalMonths, plan.durationMonths)}.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border bg-muted/35 p-3"><p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CircleDollarSign className="size-3.5 text-primary" aria-hidden="true" />Price</p><p className="mt-1 font-semibold">{formatPrice(plan.price, plan.currency)}</p></div>
              <div className="rounded-xl border bg-muted/35 p-3"><p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarCheck className="size-3.5 text-primary" aria-hidden="true" />Included</p><p className="mt-1 font-semibold">{visits} visits</p></div>
            </div>
            <p className="rounded-xl border bg-primary/[0.04] p-3 text-sm leading-6 text-muted-foreground">This plan can be sold from a solar system card. SolarCare then creates one visit every {plan.intervalMonths} months.</p>
          </DialogContent>
        </Dialog>
        <div className="flex w-full flex-wrap gap-2">
          <Dialog open={editing} onOpenChange={setEditing}>
            <DialogTrigger asChild><Button variant="outline" className="h-11 flex-1">Edit plan</Button></DialogTrigger>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Edit plan</DialogTitle><DialogDescription>The plan name also updates on existing subscriptions. Their visit dates and original sale prices stay the same.</DialogDescription></DialogHeader><PlanForm plan={plan} onCreated={() => { setEditing(false); onChanged(); }} /></DialogContent>
          </Dialog>
          <Dialog open={deleting} onOpenChange={setDeleting}>
            <DialogTrigger asChild><Button variant="outline" className="h-11 flex-1 text-destructive">Delete plan</Button></DialogTrigger>
            <DialogContent className="sm:max-w-sm"><DialogHeader><DialogTitle>Delete {plan.name}?</DialogTitle><DialogDescription>Plans that have been sold cannot be deleted.</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" className="h-11" onClick={() => setDeleting(false)}>Cancel</Button><Button variant="destructive" className="h-11" disabled={busy} onClick={async () => { setBusy(true); try { const result = await deletePlan(plan.id); if (!result.ok) { toast.error(result.message); return; } setDeleting(false); onChanged(); toast.success("Plan deleted"); } finally { setBusy(false); } }}>{busy ? "Deleting..." : "Delete plan"}</Button></div></DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
}
