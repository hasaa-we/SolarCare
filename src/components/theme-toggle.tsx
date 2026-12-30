"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = resolvedTheme === "dark";
  const label = mounted ? `Switch to ${isDark ? "light" : "dark"} mode` : "Toggle light or dark mode";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn("relative size-11 shrink-0 rounded-full border-border bg-card text-foreground shadow-none transition-[box-shadow,transform] duration-300 ease-out hover:bg-muted active:scale-95 focus-visible:ring-ring motion-reduce:transition-none", className)}
      aria-label={label}
      title={label}
      aria-pressed={mounted ? isDark : undefined}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      <Sun aria-hidden="true" strokeWidth={1.6} className="size-5 scale-100 rotate-0 opacity-100 transition-[transform,opacity] duration-500 dark:scale-50 dark:-rotate-90 dark:opacity-0 motion-reduce:transition-none" />
      <Moon aria-hidden="true" strokeWidth={1.6} className="absolute size-5 scale-50 rotate-90 opacity-0 transition-[transform,opacity] duration-500 dark:scale-100 dark:rotate-0 dark:opacity-100 motion-reduce:transition-none" />
    </Button>
  );
}
