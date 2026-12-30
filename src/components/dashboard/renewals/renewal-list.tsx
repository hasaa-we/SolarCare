"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { RenewalCard } from "@/components/dashboard/renewals/renewal-card";
import { EmptyState } from "@/components/layout/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { listRenewals, RENEWAL_WINDOW_DAYS, type RenewalDto } from "@/lib/renewals-api";

export function RenewalList() {
  const [renewals, setRenewals] = useState<RenewalDto[] | null>(null); // null = still loading

  const load = useCallback(() => {
    listRenewals().then(setRenewals);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (renewals === null) {
    return (
      <div role="status" aria-label="Loading renewals">
        <span className="sr-only">Loading renewals...</span>
        <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => <div key={index} className="h-72 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />)}
        </div>
      </div>
    );
  }

  const dueSoon = renewals.filter((r) => r.state === "DUE_SOON");
  const expired = renewals.filter((r) => r.state === "EXPIRED");

  const grid = (items: RenewalDto[], emptyTitle: string) =>
    items.length === 0 ? (
      <EmptyState icon={RefreshCw} title={emptyTitle} />
    ) : (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((renewal) => (
          <RenewalCard key={renewal.subscriptionId} renewal={renewal} onRenewed={load} />
        ))}
      </div>
    );

  return (
    <Tabs defaultValue="due" className="min-w-0 space-y-4">
      <TabsList className="grid w-full max-w-sm grid-cols-2 rounded-2xl border bg-muted/50 p-1 group-data-horizontal/tabs:h-12">
        <TabsTrigger value="due" className="min-h-10 gap-2 rounded-xl px-3">Due soon <span className="rounded-full bg-[var(--workspace-highlight-surface)] px-2 py-0.5 text-[11px] text-[var(--workspace-highlight)]">{dueSoon.length}</span></TabsTrigger>
        <TabsTrigger value="expired" className="min-h-10 gap-2 rounded-xl px-3">Expired <span className={`rounded-full px-2 py-0.5 text-[11px] ${expired.length > 0 ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>{expired.length}</span></TabsTrigger>
      </TabsList>
      <TabsContent value="due" className="space-y-4">
        <p className="text-sm text-muted-foreground">Plans that end within {RENEWAL_WINDOW_DAYS} days.</p>
        {grid(dueSoon, "No plans are due for renewal.")}
      </TabsContent>
      <TabsContent value="expired" className="space-y-4">
        {grid(expired, "No expired plans.")}
      </TabsContent>
    </Tabs>
  );
}
