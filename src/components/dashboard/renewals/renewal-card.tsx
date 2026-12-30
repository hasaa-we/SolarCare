"use client";

import { CalendarClock, MessageCircle, Phone, RefreshCw } from "lucide-react";
import { SellPlanDialog } from "@/components/dashboard/subscriptions/sell-plan-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatPrice } from "@/lib/plans";
import type { RenewalDto } from "@/lib/renewals-api";
import { formatDate } from "@/lib/visits";

type Props = {
  renewal: RenewalDto;
  onRenewed: () => void; // call it after a renewal is sold, so the list reloads
};

export function RenewalCard({ renewal, onRenewed }: Props) {
  const expired = renewal.state === "EXPIRED";

  return (
    <Card className={`group min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm transition-[box-shadow,transform] duration-300 ease-out motion-safe:hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none ${expired ? "border-destructive/35" : "hover:border-primary/25"}`}>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${expired ? "border-destructive/15 bg-destructive/10 text-destructive" : "border-[var(--workspace-highlight-border)] bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"}`}>
              <RefreshCw className="size-4.5 transition-transform duration-500 motion-safe:group-hover:rotate-45 motion-reduce:transition-none" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="break-words font-semibold tracking-tight">{renewal.customerName}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
              {renewal.planName}, {formatPrice(renewal.priceSnapshot, renewal.currency)}
              </p>
            </div>
          </div>
          <Badge variant={expired ? "destructive" : "secondary"} className="max-w-28 shrink-0 whitespace-normal rounded-lg px-2.5 py-1 text-center text-[11px] leading-4">
            {expired ? `Expired ${-renewal.daysLeft} days ago` : `${renewal.daysLeft} days left`}
          </Badge>
        </div>

        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${expired ? "border-destructive/20 bg-destructive/5 text-destructive" : "bg-muted/30 text-muted-foreground"}`}>
          <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
          {expired ? "Ended" : "Ends"} {formatDate(renewal.endDate)}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t pt-4">
          <Button asChild variant="outline" className="h-11 min-w-0 rounded-xl text-xs sm:text-sm">
            <a href={`tel:${renewal.customerPhone}`}>
              <Phone className="size-4" aria-hidden="true" />
              Call
            </a>
          </Button>
          <Button asChild variant="outline" className="h-11 min-w-0 rounded-xl text-xs sm:text-sm">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Hello ${renewal.customerName}, your ${renewal.planName} maintenance plan ${expired ? "has ended" : "ends"} on ${formatDate(renewal.endDate)}. Would you like to renew it?`,
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp
            </a>
          </Button>
          <div className="col-span-2 [&>button]:h-11 [&>button]:w-full [&>button]:rounded-xl [&>button]:border-primary/20 [&>button]:bg-primary/10 [&>button]:text-primary hover:[&>button]:bg-primary/15">
            <SellPlanDialog
            system={{ id: renewal.solarSystemId, customerName: renewal.customerName }}
            defaultStartDate={renewal.endDate}
            triggerLabel="Renew plan"
            onSold={onRenewed}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
