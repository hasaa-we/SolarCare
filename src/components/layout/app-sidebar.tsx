"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import BrandMark, { BrandLogo } from "@/components/brand-mark";
import {
  getNavItems,
  homeHref,
  isNavActive,
  type ShellUser,
} from "@/components/layout/nav-items";
import { UserMenu } from "@/components/layout/user-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

export function AppSidebar({ user }: { user: ShellUser }) {
  const pathname = usePathname();
  const items = getNavItems(user.role);
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="px-3 py-5 group-data-[collapsible=icon]:px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="SolarCare">
              <Link href={homeHref(user.role)} aria-label="SolarCare workspace" onClick={() => setOpenMobile(false)}>
                <span className="hidden size-8 shrink-0 items-center justify-center text-[#f8f8f8] group-data-[collapsible=icon]:flex">
                  <BrandMark className="size-8" />
                </span>
                <span className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <BrandLogo className="h-auto w-36 text-[#f8f8f8]" />
                  <span className="mt-1 truncate pl-10 text-[11px] text-sidebar-foreground/70">{user.role === "OWNER" ? "Care, connected." : "Your field companion."}</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-1">
        <SidebarGroup>
          <SidebarGroupLabel className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/70">{user.role === "OWNER" ? "Your workspace" : "In the field"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {items.map((item) => {
                const active = isNavActive(pathname, item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.label} className="relative h-11 gap-3 rounded-xl px-3 text-sidebar-foreground/70 transition-[box-shadow,transform] duration-200 data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:shadow-sm hover:text-sidebar-foreground motion-safe:active:scale-[0.98] motion-reduce:transition-none">
                      <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                        <item.icon className={active ? "text-sidebar-primary" : "text-sidebar-foreground/70"} strokeWidth={1.7} aria-hidden="true" />
                        <span>{item.label}</span>
                        {active && <ChevronRight className="ml-auto opacity-60 group-data-[collapsible=icon]:hidden" aria-hidden="true" />}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-3 border-t border-sidebar-border px-3 py-4 group-data-[collapsible=icon]:px-2">
        <UserMenu user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
