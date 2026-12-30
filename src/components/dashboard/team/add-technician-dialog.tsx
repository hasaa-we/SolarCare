"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, LoaderCircle, UserRoundPlus, Wrench } from "lucide-react";
import { Field } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { createTechnician } from "@/lib/technicians-api";
import { createTechnicianSchema, type CreateTechnicianInput } from "@/server/validators/technician";

export function AddTechnicianDialog({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateTechnicianInput>({
    resolver: zodResolver(createTechnicianSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function onSubmit(values: CreateTechnicianInput) {
    const result = await createTechnician(values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Technician added");
    setOpen(false);
    reset();
    onAdded();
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
        <Button className="h-11 gap-2 rounded-xl px-4 shadow-sm"><UserRoundPlus className="size-4" aria-hidden="true" />Add technician</Button>
      </DialogTrigger>
      <DialogContent className="top-4 max-h-[calc(100dvh-2rem)] -translate-y-0 gap-5 overflow-y-auto overscroll-contain scroll-py-6 rounded-2xl border bg-card p-5 sm:top-1/2 sm:max-w-md sm:-translate-y-1/2 sm:p-6">
        <DialogHeader className="pr-10">
          <span className="mb-2 flex size-11 items-center justify-center rounded-xl border border-[var(--workspace-highlight-border)] bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"><Wrench className="size-5" strokeWidth={1.6} aria-hidden="true" /></span>
          <DialogTitle className="text-xl font-semibold tracking-tight">Add technician</DialogTitle>
          <DialogDescription className="leading-6">Bring another pair of hands to your field team. They sign in with this email and the temporary password.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Field label="Full name" htmlFor="tech-name" error={errors.name?.message}>
            <Input
              id="tech-name"
              className="h-12 scroll-my-6 rounded-xl bg-muted/25 text-base sm:text-sm"
              placeholder="First and last name"
              autoComplete="off"
              aria-invalid={!!errors.name}
              {...register("name")}
            />
          </Field>

          <Field label="Email" htmlFor="tech-email" error={errors.email?.message}>
            <Input
              id="tech-email"
              type="email"
              inputMode="email"
              className="h-12 scroll-my-6 rounded-xl bg-muted/25 text-base sm:text-sm"
              placeholder="technician@company.com"
              autoComplete="off"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
          </Field>

          <Field
            label="Temporary password"
            htmlFor="tech-password"
            hint="At least 8 characters."
            error={errors.password?.message}
          >
            <PasswordInput
              id="tech-password"
              className="h-12 scroll-my-6 rounded-xl bg-muted/25 text-base sm:text-sm"
              placeholder="Create a temporary password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
          </Field>

          <Button type="submit" className="group/add h-12 w-full gap-2 rounded-xl shadow-sm transition-[box-shadow,transform] duration-300 hover:shadow-md active:scale-[0.99] motion-reduce:transition-none" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Add technician"}
            {isSubmitting ? <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight className="size-4 transition-transform duration-300 motion-safe:group-hover/add:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
