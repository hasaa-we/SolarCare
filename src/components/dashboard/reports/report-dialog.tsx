"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, MessageCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  generateReport,
  listReports,
  revokeReport,
  type ReportLinkDto,
  type ReportVersionDto,
} from "@/lib/reports-api";
import type { VisitDto } from "@/lib/visits-api";
import { formatDate } from "@/lib/visits";

// The owner's "Report" button for a COMPLETED visit: create a link, copy it, send it on
// WhatsApp, and switch old links off. Used inside VisitCard (see TASK-9).
export function ReportDialog({ visit }: { visit: Pick<VisitDto, "id" | "customerName"> }) {
  const [open, setOpen] = useState(false);
  const [versions, setVersions] = useState<ReportVersionDto[] | null>(null); // null = loading
  const [link, setLink] = useState<ReportLinkDto | null>(null); // the link just created
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    listReports(visit.id).then(setVersions);
  }, [visit.id]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const fullUrl = link ? `${window.location.origin}${link.url}` : "";

  async function handleGenerate() {
    setBusy(true);
    const result = await generateReport(visit.id);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setLink(result.data);
    setCopied(false);
    load();
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy. Select the link and copy it by hand.");
    }
  }

  async function handleRevoke(reportId: string) {
    const result = await revokeReport(reportId);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    if (link?.reportId === reportId) setLink(null);
    toast.success("Link switched off");
    load();
  }

  const statusOf = (v: ReportVersionDto) =>
    v.revokedAt ? "Revoked" : v.expiresAt < new Date().toISOString() ? "Expired" : "Active";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setLink(null); // the link is never shown again after closing
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-11 w-full">
          Report
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-md">
        <DialogHeader className="min-w-0 pr-10">
          <DialogTitle className="wrap-break-word leading-snug">Report for {visit.customerName}</DialogTitle>
          <DialogDescription>Send the customer a secure, read-only link to this visit&apos;s report.</DialogDescription>
        </DialogHeader>

        {link ? (
          <div className="min-w-0 space-y-4 rounded-xl border bg-muted/20 p-3 sm:p-4">
            <Alert className="p-3">
              <ShieldCheck aria-hidden="true" />
              <AlertTitle>Copy the link now</AlertTitle>
              <AlertDescription>
                For security it is shown only once. You can always create a new link.
              </AlertDescription>
            </Alert>
            <label className="grid min-w-0 gap-2 text-sm font-medium">
              Your customer&apos;s report link
              <Input readOnly value={fullUrl} className="h-11 min-w-0 bg-card text-base sm:text-sm" onFocus={(e) => e.target.select()} />
            </label>
            <div className="grid gap-2 min-[375px]:grid-cols-2">
              <Button type="button" className="h-11" onClick={handleCopy}>
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? "Copied" : "Copy link"}
              </Button>
              <Button asChild variant="outline" className="h-11">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Hello ${visit.customerName}, here is your solar maintenance report: ${fullUrl}`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  WhatsApp
                </a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Valid until {formatDate(link.expiresAt)}.</p>
          </div>
        ) : (
          <Button className="h-11 w-full" onClick={handleGenerate} disabled={busy}>
            {busy ? "Creating..." : versions && versions.length > 0 ? "Create a new link" : "Create report link"}
          </Button>
        )}

        <section className="min-w-0 space-y-3 border-t pt-4" aria-label="Report link history">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium">Link history</h3>
            {versions && <span className="text-xs text-muted-foreground">{versions.length} {versions.length === 1 ? "link" : "links"}</span>}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">Previous links cannot be copied again. Switch off a link to remove access.</p>
          {versions === null && (
            <div role="status" className="space-y-2">
              <span className="sr-only">Loading report links...</span>
              {[0, 1].map((row) => (
                <div key={row} aria-hidden="true" className="space-y-3 rounded-xl border p-3">
                  <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-5 w-16" /></div>
                  <Skeleton className="h-3 w-3/4" /><Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          )}
          {versions?.length === 0 && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No links yet. Create a report link to share this visit with your customer.</p>}
          {versions && versions.length > 0 && (
            <ul className="space-y-2">
              {versions.map((v) => (
                <li key={v.id} className="space-y-3 rounded-xl border bg-card p-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <p className="inline-flex items-center gap-2 font-medium"><Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />Link {v.version}</p>
                    <Badge variant={statusOf(v) === "Active" ? "secondary" : "outline"}>{statusOf(v)}</Badge>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Created {formatDate(v.createdAt)}<br />Expires {formatDate(v.expiresAt)}
                    </p>
                    {statusOf(v) === "Active" && (
                      <Button type="button" variant="outline" size="sm" className="h-11" aria-label={`Switch off link ${v.version}`} onClick={() => handleRevoke(v.id)}>
                        Switch off
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
