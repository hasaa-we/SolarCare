"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, CalendarCheck } from "lucide-react";
import { Field, selectClassName } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CURRENCIES, DURATION_OPTIONS, INTERVAL_OPTIONS, describeDuration, describePlan, visitsInPlan } from "@/lib/plans";
import { createPlan, updatePlan, type PlanDto } from "@/lib/plans-api";
import { planSchema, type PlanInput } from "@/server/validators/plan";

export function PlanForm({
  onCreated,
  plan,
}: {
  onCreated: (plan: PlanDto) => void;
  plan?: PlanDto;
}) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PlanInput>({
    resolver: zodResolver(planSchema),
    defaultValues: plan ? { name: plan.name, price: plan.price, currency: plan.currency as PlanInput["currency"], intervalMonths: plan.intervalMonths, durationMonths: plan.durationMonths } : { name: "", currency: "USD", intervalMonths: 3, durationMonths: 12 },
  });

  const [intervalMonths, durationMonths] = useWatch({
    control,
    name: ["intervalMonths", "durationMonths"],
  });
  const visits = visitsInPlan(intervalMonths, durationMonths);

  async function onSubmit(values: PlanInput) {
    const result = plan ? await updatePlan(plan.id, values) : await createPlan(values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(plan ? "Plan updated" : "Plan saved");
    onCreated(result.data);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-2xl space-y-5 rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-7" noValidate>
      <div className="flex items-start gap-3 border-b border-border/70 pb-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--workspace-highlight-border)] bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"><CalendarCheck className="size-5" strokeWidth={1.6} aria-hidden="true" /></span>
        <div><h2 className="font-semibold tracking-tight">Build your care schedule</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Set the price and visit frequency. The included visits update as you choose.</p></div>
      </div>
      {/* These two fields are finished. Copy their patterns for the rest. */}
      <Field label="Plan name" htmlFor="name" error={errors.name?.message}>
        <Input
          id="name"
          className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
          placeholder="For example: Premium care"
          autoComplete="off"
          aria-invalid={!!errors.name}
          {...register("name")}
        />
      </Field>

      {/* A required number: valueAsNumber turns the text into a number */}
      <Field label="Price" htmlFor="price" error={errors.price?.message}>
        <Input
          id="price"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
          aria-invalid={!!errors.price}
          {...register("price", { valueAsNumber: true })}
        />
      </Field>

      <Field label="Currency" htmlFor="currency" error={errors.currency?.message}>
        <select
          id="currency"
          className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
          aria-invalid={!!errors.currency}
          {...register("currency")}
        >
          {CURRENCIES.map((currency) => (
            <option key={currency} value={currency}>{currency}</option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Visit every" htmlFor="intervalMonths" error={errors.intervalMonths?.message}>
          <select
            id="intervalMonths"
            className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
            aria-invalid={!!errors.intervalMonths}
            {...register("intervalMonths", { valueAsNumber: true })}
          >
            {INTERVAL_OPTIONS.map((months) => (
              <option key={months} value={months}>
                {months} {months === 1 ? "month" : "months"}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Plan lasts" htmlFor="durationMonths" error={errors.durationMonths?.message}>
          <select
            id="durationMonths"
            className={`${selectClassName} h-12 min-w-0 rounded-xl border-border/80 bg-background/65 pr-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
            aria-invalid={!!errors.durationMonths}
            {...register("durationMonths", { valueAsNumber: true })}
          >
            {DURATION_OPTIONS.map((months) => (
              <option key={months} value={months}>{describeDuration(months)}</option>
            ))}
          </select>
        </Field>
      </div>

      <div aria-live="polite" aria-atomic="true">
        {visits > 0 && (
          <p className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm leading-6 text-muted-foreground">
            {describePlan(intervalMonths, durationMonths)}:{" "}
            <span className="font-medium text-foreground">
              {visits} {visits === 1 ? "visit" : "visits"} included
            </span>
          </p>
        )}
      </div>

      <Button type="submit" className="h-12 w-full rounded-xl px-6 shadow-sm transition-[box-shadow,transform] duration-300 hover:shadow-md motion-safe:active:scale-[0.98] motion-reduce:transition-none sm:w-auto" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save plan"}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
