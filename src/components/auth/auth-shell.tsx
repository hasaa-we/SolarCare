"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand-mark";

export function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const connecting = pathname.startsWith("/connect/chatgpt/");

  return (
    <main
      className={[
        // Layout
        "group/auth relative isolate flex min-h-svh flex-col items-center justify-start overflow-hidden bg-[var(--auth-page)] px-4 py-5 text-[var(--auth-text)] sm:px-6 sm:py-8",
        // Shared charcoal/lime brand tokens, including accessible accents on light surfaces.
        "[--auth-page:#f8f8f8] [--auth-card:#ffffff] [--auth-text:#202020] [--auth-muted:#63665e] [--auth-accent:#337418] [--auth-icon-bg:#202020] [--auth-icon-border:#3b4436] [--auth-input:#f4f5f1] [--auth-focus:#337418] [--auth-panel:#eeefeb] [--auth-glow:rgba(93,214,44,0.10)] [--auth-cta-from:#6cde40] [--auth-cta-to:#5dd62c] [--auth-cta-text:#0f0f0f] [--auth-sun:#5dd62c]",
        // Follow the same light/dark preference as the landing page and workspace.
        "dark:[--auth-page:#0f0f0f] dark:[--auth-card:#202020] dark:[--auth-text:#f8f8f8] dark:[--auth-muted:#b8b8b0] dark:[--auth-accent:#5dd62c] dark:[--auth-input:#171717] dark:[--auth-focus:#5dd62c] dark:[--auth-panel:#262723]",
        // Palette colors swap together; only interaction shadows and motion transition.
        "[&_[data-slot=card]]:bg-[var(--auth-card)] [&_[data-slot=card]]:text-[var(--auth-text)] [&_[data-slot=card-description]]:text-[var(--auth-muted)] [&_[data-slot=card-header]>p]:text-[var(--auth-accent)]",
      ].join(" ")}
    >
      <div className="w-full max-w-md">
        <header className="mb-4 text-center">
          <div className="mx-auto mb-2 grid w-fit grid-cols-[2.75rem_auto_2.75rem] items-center gap-2 sm:gap-3">
            <span aria-hidden="true" />
            <Link href="/" aria-label="SolarCare home" className="inline-flex min-h-11 items-center rounded-lg transition-opacity duration-300 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--auth-focus)]"><BrandLogo className="h-auto w-44 text-[var(--auth-text)] sm:w-52" /></Link>
            <ThemeToggle className="border-[var(--auth-muted)]/25 bg-[var(--auth-panel)] text-[var(--auth-accent)] hover:bg-[var(--auth-input)]" />
          </div>
          <p className="text-center text-sm text-[var(--auth-muted)]">Care that keeps going.</p>
          {!connecting && <nav aria-label="Account access" className="mx-auto mt-3 grid w-full max-w-72 grid-cols-2 gap-1 rounded-full border border-[var(--auth-muted)]/20 bg-[var(--auth-panel)] p-1">
            {[
              { href: "/login", label: "Log in" },
              { href: "/register", label: "Create account" },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className={`flex min-h-11 items-center justify-center rounded-full px-3 text-sm font-medium transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--auth-focus)] motion-reduce:transition-none ${pathname === href ? "bg-[var(--auth-card)] text-[var(--auth-text)] shadow-sm ring-1 ring-[var(--auth-muted)]/10" : "text-[var(--auth-muted)] hover:bg-[var(--auth-card)]/60 hover:text-[var(--auth-text)]"}`}
              >
                {label}
              </Link>
            ))}
          </nav>}
        </header>
        {children}
      </div>
    </main>
  );
}
