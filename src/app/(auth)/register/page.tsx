import { RegisterForm } from "@/components/auth/register-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <Card className="rounded-[2rem] border border-[var(--auth-muted)]/20 bg-[var(--auth-card)] text-[var(--auth-text)] shadow-xl shadow-black/5 ring-0 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--auth-accent)]">Start your next chapter</p>
          <Link href="/" className="group inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-medium text-[var(--auth-muted)] transition-colors hover:bg-[var(--auth-panel)] hover:text-[var(--auth-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--auth-focus)]"><ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />Back to home</Link>
        </div>
        <CardTitle className="text-3xl font-semibold tracking-tight"><h1>Create account</h1></CardTitle>
        <CardDescription className="leading-6 text-[var(--auth-muted)]">Bring your team together and keep every solar system cared for.</CardDescription>
      </CardHeader>
      <CardContent><RegisterForm /></CardContent>
    </Card>
  );
}
