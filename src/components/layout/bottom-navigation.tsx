"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { getMobileNavItems, isNavActive, type Role } from "@/components/layout/nav-items";

export function BottomNavigation({ role }: { role: Role }) {
  const pathname = usePathname();
  const items = getMobileNavItems(role);

  if (items.length < 2) return null;

  return (
    <nav aria-label="Mobile workspace navigation" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 text-foreground shadow-[0_-6px_24px_-16px_var(--foreground)] backdrop-blur-xl md:hidden">
      <div className="flex items-stretch justify-around px-1 pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => {
          const active = isNavActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-transform duration-300 ease-out motion-safe:active:scale-[0.985] motion-reduce:transition-none",
                active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", active && "bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]")}><Icon className={cn("size-[18px]", active && "stroke-[2px]")} aria-hidden="true" /></span>
              <span className="truncate">{item.label}</span>
              {active && (
                <span className="absolute top-0 h-0.5 w-7 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
