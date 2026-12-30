"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, UserRound } from "lucide-react";
import { Field } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createCustomer, type CustomerDto } from "@/lib/customers-api";
import { customerSchema, type CustomerInput } from "@/server/validators/customer";

export function CustomerForm({
  onCreated,
}: {
  onCreated: (customer: CustomerDto) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", phone: "", address: "" },
  });

  async function onSubmit(values: CustomerInput) {
    const result = await createCustomer(values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Customer added");
    onCreated(result.data);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-2xl space-y-5" noValidate>
      <Card className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm transition-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
        <CardHeader>
          <span className="mb-2 flex size-11 items-center justify-center rounded-2xl border border-[var(--workspace-highlight-border)] bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"><UserRound className="size-5" strokeWidth={1.6} aria-hidden="true" /></span>
          <CardTitle>Customer details</CardTitle>
          <p className="text-sm text-muted-foreground">Add the contact details your team needs for future visits.</p>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Full name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
                autoComplete="off"
                aria-invalid={!!errors.name}
                {...register("name")}
              />
            </Field>
          </div>

          <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <Input
              id="phone"
              type="tel"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              autoComplete="tel"
              aria-invalid={!!errors.phone}
              {...register("phone")}
            />
          </Field>

          <Field label="Address" htmlFor="address" error={errors.address?.message}>
            <Input
              id="address"
              className="h-12 rounded-xl border-border/80 bg-background/65 px-3.5 shadow-none transition-shadow duration-200 focus-visible:ring-primary/15"
              autoComplete="street-address"
              aria-invalid={!!errors.address}
              {...register("address")}
            />
          </Field>
        </CardContent>
      </Card>

      <Button type="submit" className="h-12 w-full rounded-xl px-6 shadow-sm transition-[box-shadow,transform] duration-300 ease-out hover:shadow-md motion-safe:active:scale-[0.98] motion-reduce:transition-none sm:w-auto" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save customer"}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
