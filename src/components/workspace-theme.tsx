"use client";

import { createContext, useContext, type ReactNode } from "react";

const WorkspaceThemeContext = createContext("");

// Portaled menus and dialogs receive the same UI tokens as the workspace.
// Outside this provider the existing application theme is unchanged.
export function useWorkspaceThemeClassName() {
  return useContext(WorkspaceThemeContext);
}

export function WorkspaceThemeProvider({ children }: { children: ReactNode }) {
  const themeClassName = [
    "motion-reduce:animate-none! motion-reduce:transition-none!",
    "[--workspace-highlight:#337418] [--workspace-highlight-surface:#e5f3df] [--workspace-highlight-border:rgba(51,116,24,0.20)] dark:[--workspace-highlight:#5dd62c] dark:[--workspace-highlight-surface:#293723] dark:[--workspace-highlight-border:rgba(93,214,44,0.22)] [&_[data-slot=button]]:transition-[background-color,border-color,color,box-shadow,transform,translate,opacity] [&_[data-slot=button]]:duration-300 [&_[data-slot=button]]:ease-[cubic-bezier(0.22,1,0.36,1)] [&_[data-slot=button]]:motion-safe:active:scale-[0.985] [&_[data-slot=button]]:motion-reduce:transition-none",
    // Text, navigation, controls, and surfaces stay neutral in either palette.
    "[--background:#f8f8f8] [--foreground:#202020] [--card:#ffffff] [--card-foreground:#202020] [--popover:#ffffff] [--popover-foreground:#202020] [--secondary:#eeefeb] [--secondary-foreground:#363a32] [--muted:#eeefeb] [--muted-foreground:#63665e] [--accent-foreground:#234c12] [--border:#dedfd8] [--input:#c4c7bd] [--workspace-hero:#202020] [--workspace-hero-text:#f8f8f8] [--workspace-hero-muted:#c6c6bf] [--workspace-cta:#5dd62c] [--workspace-ink:#0f0f0f] [--workspace-art:#5dd62c]",
    "[--sidebar:#0f0f0f] [--sidebar-foreground:#ededdf] [--sidebar-primary:#5dd62c] [--sidebar-primary-foreground:#0f0f0f] [--sidebar-accent:#25351f] [--sidebar-accent-foreground:#f8f8f8] [--sidebar-border:#33362d] [--sidebar-ring:#5dd62c]",
    "dark:[--sidebar:#1b1d19] dark:[--sidebar-foreground:#ededdf] dark:[--sidebar-accent:#2d4023] dark:[--sidebar-border:#3b3f34]",
    "dark:[--background:#0f0f0f] dark:[--foreground:#f8f8f8] dark:[--card:#202020] dark:[--card-foreground:#f8f8f8] dark:[--popover:#242523] dark:[--popover-foreground:#f8f8f8] dark:[--secondary:#2a2c27] dark:[--secondary-foreground:#e5e5df] dark:[--muted:#262723] dark:[--muted-foreground:#b8b8b0] dark:[--accent-foreground:#d4edc9] dark:[--border:#383b32] dark:[--input:#53594b] dark:[--destructive:#f19a91]",
    "[&_button[data-variant=default]]:bg-[var(--workspace-cta)] [&_button[data-variant=default]]:text-[var(--workspace-ink)] [&_button[data-variant=default]]:hover:brightness-105 [&_a[data-variant=default]]:bg-[var(--workspace-cta)] [&_a[data-variant=default]]:text-[var(--workspace-ink)] [&_a[data-variant=default]]:hover:brightness-105 [&_button[data-size=default]]:min-h-11 [&_a[data-size=default]]:min-h-11",
    "[--primary:#337418] [--primary-foreground:#f8f8f8] [--accent:#e5f3df] [--ring:#337418]",
    "dark:[--primary:#5dd62c] dark:[--primary-foreground:#0f0f0f] dark:[--accent:#293723] dark:[--ring:#5dd62c]",
  ].join(" ");

  return (
    <WorkspaceThemeContext.Provider value={themeClassName}>
      <div data-workspace="" className={`${themeClassName} group/workspace min-h-svh bg-background text-foreground`}>
        {children}
      </div>
    </WorkspaceThemeContext.Provider>
  );
}
