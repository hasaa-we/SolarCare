"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getPageTitle, type ShellUser } from "@/components/layout/nav-items";
import { WorkspaceAppearanceMenu } from "@/components/layout/workspace-controls";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

import { UserMenu } from "@/components/layout/user-menu";

export function Topbar({ user }: { user: ShellUser }) {
  const pathname = usePathname();
  const title = pathname.startsWith("/technician/visits/") ? "Visit details" : getPageTitle(pathname, user.role);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border/80 bg-background/95 px-3 text-foreground backdrop-blur-xl md:gap-3 md:px-6">
      <SidebarTrigger className="size-11 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground" />
      <Separator orientation="vertical" className="hidden self-center data-[orientation=vertical]:h-5 sm:block" />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2 text-sm"><span className="hidden text-muted-foreground lg:inline">{user.role === "OWNER" ? "Workspace" : "Field workspace"}</span><ChevronRight className="hidden size-3.5 shrink-0 text-muted-foreground/60 lg:block" aria-hidden="true" /><p className="truncate font-semibold tracking-tight">{title}</p></div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <WorkspaceAppearanceMenu />
        <UserMenu user={user} variant="topbar" />
      </div>
    </header>
  );
}
