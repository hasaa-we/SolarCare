"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, ClipboardList, RefreshCw, TrendingUp, Users, Wallet, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardStats, type DashboardStatsDto } from "@/lib/dashboard-api";
import { formatPrice } from "@/lib/plans";

type StatProps = { label: string; icon: LucideIcon; value: React.ReactNode; hint?: string; alert?: boolean };

function Stat({ label, icon: Icon, value, hint, alert = false }: StatProps) {
  return (
    <Card className={`group relative min-h-44 min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm transition-[box-shadow,transform] duration-300 ease-out motion-safe:hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none ${alert ? "border-destructive/30" : "hover:border-primary/30"}`}>
      <Icon className={`pointer-events-none absolute -bottom-4 -right-3 size-24 rotate-[-12deg] ${alert ? "text-destructive/[0.035]" : "text-primary/[0.035]"}`} strokeWidth={1} aria-hidden="true" />
      <CardHeader className="relative flex flex-row items-center justify-between gap-3 pb-0">
        <CardTitle className={`text-sm font-medium ${alert ? "text-destructive" : "text-muted-foreground"}`}>{label}</CardTitle>
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-500 ease-out motion-safe:group-hover:rotate-6 motion-reduce:transition-none ${alert ? "border-destructive/15 bg-destructive/10 text-destructive" : "border-[var(--workspace-highlight)]/15 bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"}`}><Icon className="size-4.5" aria-hidden="true" /></span>
      </CardHeader>
      <CardContent className="relative mt-auto">
        <div className="break-words text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
        {hint && <p className={`mt-2 inline-flex items-center gap-1.5 text-xs leading-5 ${alert ? "font-medium text-destructive" : "text-muted-foreground"}`}>{alert && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-destructive" />}{hint}</p>}
      </CardContent>
    </Card>
  );
}

export function StatsGrid() {
  const [stats, setStats] = useState<DashboardStatsDto | null>(null); // null = still loading

  useEffect(() => {
    getDashboardStats().then(setStats);
  }, []);

  if (!stats) {
    return (
      <div role="status" aria-label="Loading dashboard statistics">
        <span className="sr-only">Loading dashboard statistics...</span>
        <div aria-hidden="true" className="grid gap-6 xl:grid-cols-3">
          {[0, 1, 2].map((index) => <div key={index}><div className="mb-3 h-4 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" /><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">{[0, 1].map((card) => <div key={card} className="h-44 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />)}</div></div>)}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <StatGroup label="Customers">
        <Stat label="Customers" icon={Users} value={stats.customers} hint={`${stats.systems} solar systems`} />
        <Stat label="Active plans" icon={ClipboardList} value={stats.activePlans} hint={`${stats.plansSoldThisMonth} sold this month`} />
      </StatGroup>
      <StatGroup label="Visits">
        <Stat label="Visits completed" icon={CalendarCheck} value={`${stats.visitsCompleted} / ${stats.visitsBooked}`} hint={stats.visitsOverdue > 0 ? `${stats.visitsOverdue} overdue` : "No overdue visits"} alert={stats.visitsOverdue > 0} />
        <Stat label="Renewals" icon={RefreshCw} value={stats.renewalsDueSoon + stats.renewalsExpired} hint={`${stats.renewalsDueSoon} due soon, ${stats.renewalsExpired} expired`} alert={stats.renewalsExpired > 0} />
      </StatGroup>
      <StatGroup label="Revenue">
        <Stat label="Monthly recurring revenue" icon={Wallet} value={stats.monthlyRecurringRevenue.length === 0 ? "0" : <div className="space-y-1 text-2xl">{stats.monthlyRecurringRevenue.map((line) => <p key={line.currency}>{formatPrice(line.amount, line.currency)}</p>)}</div>} hint="From active plans, per month" />
        <Stat label="Plans sold this month" icon={TrendingUp} value={stats.plansSoldThisMonth} />
      </StatGroup>
    </div>
  );
}

function StatGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-center gap-3"><h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--workspace-highlight)]">{label}</h2><span aria-hidden="true" className="h-px flex-1 bg-border" /></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">{children}</div>
    </section>
  );
}
