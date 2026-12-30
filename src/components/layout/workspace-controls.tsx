"use client";

import { ThemeToggle } from "@/components/theme-toggle";

export function WorkspaceAppearanceMenu() {
  return (
    <ThemeToggle className="rounded-xl text-muted-foreground hover:text-foreground" />
  );
}
