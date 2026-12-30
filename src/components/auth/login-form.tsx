"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, LoaderCircle, LockKeyhole, Mail } from "lucide-react";

import { AuthField, AuthFormAccent, authInputClassName, authSubmitClassName } from "@/components/auth/auth-form-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { loginUser } from "@/lib/auth-api";
import { loginSchema, type LoginInput } from "@/server/validators/auth";

export function LoginForm({ connecting = false }: { connecting?: boolean }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    try {
      const result = await loginUser(values);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      if (connecting) {
        // Better Auth verifies the signed OAuth request and owns the redirect.
        // Do not replace it with the usual dashboard navigation.
        toast.success("Signed in. Continuing your connection.");
        return;
      }
      toast.success("Welcome back! Redirecting to your dashboard.");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      toast.error("Something went wrong while signing you in.");
    }
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5 transition-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
      noValidate
      aria-busy={isSubmitting}
    >
      <AuthFormAccent />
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

      <AuthField id="password" label="Password" icon={LockKeyhole} error={errors.password?.message}>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          className={authInputClassName}
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          {...register("password")}
        />
      </AuthField>

      <Button
        type="submit"
        className={authSubmitClassName}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Logging in..." : connecting ? "Log in and continue" : "Log in"}
        {isSubmitting ? <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight className="size-4 transition-transform duration-300 motion-safe:group-hover/submit:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />}
      </Button>

      <p className="border-t border-[var(--auth-muted)]/15 pt-4 text-center text-sm leading-6 text-[var(--auth-muted)]">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center rounded-sm font-semibold text-[var(--auth-accent)] underline decoration-current/30 underline-offset-4 hover:text-[var(--auth-text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--auth-focus)]"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
