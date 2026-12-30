"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarCheck, CalendarDays, CircleDollarSign, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Field, selectClassName } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/plans";
import { listPlans, type PlanDto } from "@/lib/plans-api";
import { planEndDate, previewVisitDates } from "@/lib/schedule-preview";
import { sellPlan } from "@/lib/subscriptions-api";
import type { SystemDto } from "@/lib/systems-api";
import { formatDate } from "@/lib/visits";
import { sellPlanSchema, type SellPlanInput } from "@/server/validators/subscription";

type Props = {
  system: Pick<SystemDto, "id" | "customerName">;
  onSold: () => void; // the parent reloads its plan line
  defaultStartDate?: string;
  triggerLabel?: string;
};

export function SellPlanDialog({
  system,
  onSold,
  defaultStartDate,
  triggerLabel = "Sell a plan",
}: Props) {
  const [open, setOpen] = useState(false);
  const [plans, setPlans] = useState<PlanDto[] | null>(null); // null = not loaded yet

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SellPlanInput>({
    resolver: zodResolver(sellPlanSchema),
    defaultValues: {
      solarSystemId: system.id,
      planId: "",
      startDate: defaultStartDate ?? format(new Date(), "yyyy-MM-dd"),
    },
  });

  // Load the plans the first time the dialog opens
  useEffect(() => {
    if (open && plans === null) listPlans().then(setPlans);
  }, [open, plans]);

  const [planId, startDate] = useWatch({ control, name: ["planId", "startDate"] });
  const plan = plans?.find((p) => p.id === planId) ?? null;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate ?? "");
  const visitDates =
    plan && validDate ? previewVisitDates(startDate, plan.intervalMonths, plan.durationMonths) : [];

  async function onSubmit(values: SellPlanInput) {
    const result = await sellPlan(values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(`Plan sold. ${result.data.visits.length} visits were created.`);
    setOpen(false);
    reset();
    onSold();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15">
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto rounded-3xl p-5 sm:max-w-lg sm:p-7">
        <DialogHeader className="pr-10">
          <DialogTitle>Sell a maintenance plan</DialogTitle>
          <DialogDescription>For {system.customerName}&apos;s solar system.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Field label="Maintenance plan" htmlFor="planId" error={errors.planId?.message}>
            <select
              id="planId"
              className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
              aria-invalid={!!errors.planId}
              {...register("planId")}
            >
              <option value="">{plans === null ? "Loading plans..." : "Choose a plan"}</option>
              {plans?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatPrice(p.price, p.currency)})
                </option>
              ))}
            </select>
          </Field>

          <Field label="Start date" htmlFor="startDate" error={errors.startDate?.message}>
            <Input
              id="startDate"
              type="date"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              aria-invalid={!!errors.startDate}
              {...register("startDate")}
            />
          </Field>

          {plan && validDate && (
            <section aria-live="polite" className="overflow-hidden rounded-2xl border bg-muted/35">
              <div className="flex items-start justify-between gap-3 border-b bg-card/60 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]">
                    <CalendarCheck className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Your visit schedule</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{plan.name}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="shrink-0 px-2.5 py-1">
                  {visitDates.length} {visitDates.length === 1 ? "visit" : "visits"}
                </Badge>
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <div className="rounded-xl border bg-card/70 p-3">
                  <p className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground"><CircleDollarSign className="size-3.5 text-primary" aria-hidden="true" />Plan ends</p>
                  <p className="mt-1 text-sm font-semibold">{formatDate(planEndDate(startDate, plan.durationMonths))}</p>
                </div>
                <div className="rounded-xl border bg-card/70 p-3">
                  <p className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground"><Sparkles className="size-3.5 text-primary" aria-hidden="true" />First visit</p>
                  <p className="mt-1 text-sm font-semibold">{visitDates[0] ? formatDate(visitDates[0]) : "—"}</p>
                </div>
              </div>
              <ol className="space-y-2 px-4 pb-4">
                {visitDates.map((date, index) => (
                  <li key={date} className="flex items-center gap-3 rounded-xl border bg-card/65 px-3 py-2.5 text-sm">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">{index + 1}</span>
                    <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="font-medium">{formatDate(date)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <Button type="submit" className="h-12 w-full rounded-xl shadow-sm transition-[box-shadow,transform] duration-300 hover:shadow-md motion-safe:active:scale-[0.98] motion-reduce:transition-none" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Sell plan"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
