import {
  CalendarCheck,
  ClipboardList,
  LayoutDashboard,
  RefreshCw,
  PanelTop,
  Users,
  Wrench,
  ScrollText,
  UserCog,
  type LucideIcon,
} from "lucide-react";

export type Role = "OWNER" | "TECHNICIAN";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: Role[];
  /** Shown in the phone bar. The full list still lives in the sidebar. */
  mobile?: boolean;
};

export type ShellUser = {
  name: string;
  email: string;
  role: Role;
};

// ONE list used by the sidebar and the phone bar, so they never disagree.
export const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, roles: ["OWNER"], mobile: true },
  { label: "Customers", href: "/customers", icon: Users, roles: ["OWNER"], mobile: true },
  { label: "Systems", href: "/systems", icon: PanelTop, roles: ["OWNER"], mobile: true },
  { label: "Plans", href: "/plans", icon: ClipboardList, roles: ["OWNER"] },
  { label: "Visits", href: "/visits", icon: CalendarCheck, roles: ["OWNER"], mobile: true },
  { label: "Renewals", href: "/renewals", icon: RefreshCw, roles: ["OWNER"] },
  { label: "Team", href: "/team", icon: UserCog, roles: ["OWNER"] },
  { label: "My visits", href: "/technician", icon: Wrench, roles: ["TECHNICIAN"], mobile: true },
  { label: "Logs", href: "/technician/logs", icon: ScrollText, roles: ["TECHNICIAN"], mobile: true },
];

export function getNavItems(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function getMobileNavItems(role: Role): NavItem[] {
  return getNavItems(role).filter((item) => item.mobile);
}

export function homeHref(role: Role): string {
  return role === "OWNER" ? "/dashboard" : "/technician";
}

/** Exact match for home routes, prefix match for everything else. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/dashboard" || href === "/technician") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getPageTitle(pathname: string, role: Role): string {
  const match = [...getNavItems(role)]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => isNavActive(pathname, item.href));

  if (match) return match.label;

  const segment = pathname.split("/").filter(Boolean).at(-1);
  if (!segment) return "Workplace";
  return segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " ");
}
