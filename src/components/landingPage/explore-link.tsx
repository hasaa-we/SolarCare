"use client";

import Link from "next/link";
import { ArrowDown } from "lucide-react";
import type { MouseEvent } from "react";

export default function ExploreLink({ target, label }: { target: "features" | "how-it-works"; label: string }) {
  function scrollToSection(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(target);
    if (!section) return;
    try {
      const reducedMotion = typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      section.focus({ preventScroll: true });
      if (window.location.hash !== `#${target}`) window.history.pushState(null, "", `#${target}`);
      event.preventDefault();
    } catch {
      // Keep the native hash link working if enhanced scrolling is unavailable.
    }
  }

  return (
    <Link href={`#${target}`} onClick={scrollToSection} className="group flex min-h-11 items-center gap-3 rounded-sm text-muted-foreground transition-colors duration-300 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
      {label} <ArrowDown className="h-4 w-4 transition-transform duration-300 ease-out motion-safe:group-hover:translate-y-1 motion-safe:group-focus-visible:translate-y-1" aria-hidden="true" />
    </Link>
  );
}
