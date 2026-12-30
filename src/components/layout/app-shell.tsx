"use client";

import type { ReactNode } from "react";
import type { ShellUser } from "@/components/layout/nav-items";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { BottomNavigation } from "@/components/layout/bottom-navigation";
import { Topbar } from "@/components/layout/topbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WorkspaceThemeProvider } from "@/components/workspace-theme";

export function AppShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  return (
    <WorkspaceThemeProvider>
    <TooltipProvider>
      <SidebarProvider className="bg-background">
        <AppSidebar user={user} />
        <SidebarInset className="min-w-0">
          <Topbar user={user} />
          <div className="mx-auto w-full max-w-[96rem] min-w-0 flex-1 px-4 py-5 pb-24 md:px-7 md:py-7 md:pb-8 lg:px-9 [&_[data-slot=input]]:min-h-11 [&_[data-slot=input]]:rounded-xl [&_[data-slot=input]]:bg-background/70 [&_[data-slot=textarea]]:rounded-xl [&_select]:min-h-11 [&_select]:rounded-xl [&_[data-slot=button][data-size=default]]:min-h-11 [&_[data-slot=button][data-size=default]]:rounded-xl [&_[data-slot=card]]:ring-0">{children}</div>
          <BottomNavigation role={user.role} />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
    </WorkspaceThemeProvider>
  );
}
