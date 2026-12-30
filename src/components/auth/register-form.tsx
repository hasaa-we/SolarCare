"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, Building2, LoaderCircle, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";

import { AuthField, AuthFormAccent, authInputClassName, authSubmitClassName } from "@/components/auth/auth-form-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { registerOwner } from "@/lib/auth-api";
import { registerSchema, type RegisterInput } from "@/server/validators/auth";

export function RegisterForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      businessName: "",
      name: "",
      email: "",
      password: "",
      businessPhone: "",
    },
  });

  async function onSubmit(values: RegisterInput) {
    try {
      const result = await registerOwner(values);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success("Your workspace is ready.");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      toast.error("Something went wrong while creating your account.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-3 transition-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
      noValidate
      aria-busy={isSubmitting}
    >
      <AuthFormAccent variant="battery" />
      <div className="flex items-center gap-3 pb-1" aria-hidden="true"><span className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[var(--auth-accent)]">Your workspace</span><span className="h-px flex-1 bg-[var(--auth-accent)]/20" /></div>
      <AuthField id="businessName" label="Business name" icon={Building2} error={errors.businessName?.message}>
        <Input
          id="businessName"
          type="text"
          autoComplete="organization"
          placeholder="Your company name"
          className={authInputClassName}
          aria-invalid={!!errors.businessName}
          aria-describedby={
            errors.businessName ? "businessName-error" : undefined
          }
          {...register("businessName")}
        />
      </AuthField>

      <AuthField id="name" label="Your full name" icon={UserRound} error={errors.name?.message}>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          placeholder="First and last name"
          className={authInputClassName}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
          {...register("name")}
        />
      </AuthField>

      <div className="flex items-center gap-3 pb-1 pt-2" aria-hidden="true"><span className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[var(--auth-accent)]">Your account</span><span className="h-px flex-1 bg-[var(--auth-accent)]/20" /></div>
      <AuthField id="email" label="Email address" icon={Mail} error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          className={authInputClassName}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
      </AuthField>

      <AuthField id="password" label="Password" icon={LockKeyhole} error={errors.password?.message} hint="Use at least 8 characters.">
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="Create a password"
          className={authInputClassName}
          aria-invalid={!!errors.password}
          aria-describedby={
            errors.password ? "password-hint password-error" : "password-hint"
          }
          {...register("password")}
        />
      </AuthField>

      <AuthField id="businessPhone" label="Business phone (optional)" icon={Phone} error={errors.businessPhone?.message}>
        <Input
          id="businessPhone"
          type="tel"
          autoComplete="tel"
          placeholder="+961 3 123 456"
          className={authInputClassName}
          aria-invalid={!!errors.businessPhone}
          aria-describedby={
            errors.businessPhone ? "businessPhone-error" : undefined
          }
          {...register("businessPhone")}
        />
      </AuthField>

      <Button
        type="submit"
        className={authSubmitClassName}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Creating account..." : "Create account"}
        {isSubmitting ? <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight className="size-4 transition-transform duration-300 motion-safe:group-hover/submit:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />}
      </Button>

      <p className="border-t border-[var(--auth-muted)]/15 pt-5 text-center text-sm leading-6 text-[var(--auth-muted)]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-sm font-semibold text-[var(--auth-accent)] underline decoration-current/30 underline-offset-4 hover:text-[var(--auth-text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--auth-focus)]"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
