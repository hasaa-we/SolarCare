"use client";

import { useEffect, useState } from "react";
import { CircleAlert, Phone, Printer } from "lucide-react";
import BrandMark from "@/components/brand-mark";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CHECKLIST_ITEMS, CHECKLIST_STATUS_LABELS, type ChecklistStatus } from "@/lib/checklist";
import { getPublicReport, type PublicReportDto } from "@/lib/reports-api";
import { formatDate } from "@/lib/visits";

const STATUS_BADGE: Record<ChecklistStatus, "default" | "secondary" | "outline" | "destructive"> = {
  OK: "secondary",
  ISSUE: "destructive",
  NOT_APPLICABLE: "outline",
};

const labelOf = (key: string) => CHECKLIST_ITEMS.find((item) => item.key === key)?.label ?? key;

// The page a CUSTOMER opens from the link. No account, no navigation, read-only.
// Most customers open it on a phone from a WhatsApp message.
export function PublicReportView({ token }: { token: string }) {
  const [report, setReport] = useState<PublicReportDto | null | undefined>(undefined); // undefined = loading, null = invalid

  useEffect(() => {
    getPublicReport(token).then(setReport);
  }, [token]);

  if (report === undefined) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-5 p-4 sm:p-8" aria-busy="true" aria-label="Loading maintenance report">
        <span role="status" className="sr-only">Loading report...</span>
        <Card aria-hidden="true">
          <CardHeader className="space-y-3">
            <Skeleton className="h-4 w-32" /><Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-4 w-1/2" /><Skeleton className="h-11 w-full sm:w-48" />
          </CardHeader>
        </Card>
        {[0, 1].map((section) => (
          <Card key={section} aria-hidden="true">
            <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" />
            </CardContent>
          </Card>
        ))}
        <Card aria-hidden="true">
          <CardHeader><Skeleton className="h-6 w-28" /></CardHeader>
          <CardContent className="space-y-4">
            {[0, 1, 2, 3].map((row) => <div key={row} className="flex items-center justify-between gap-4 border-b pb-4"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-6 w-16" /></div>)}
          </CardContent>
        </Card>
      </main>
    );
  }

  // Unknown, expired and revoked links look exactly the same (it must not reveal which)
  if (report === null) {
    return (
      <main className="mx-auto w-full max-w-md p-4 sm:p-8">
        <Alert variant="destructive">
          <AlertTitle>This link is no longer valid</AlertTitle>
          <AlertDescription>Ask your solar company to send you a new report link.</AlertDescription>
        </Alert>
      </main>
    );
  }

  const issues = report.checklist.filter((item) => item.status === "ISSUE");
  const orderedChecklist = [...issues, ...report.checklist.filter((item) => item.status !== "ISSUE")];

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 p-4 wrap-break-word sm:space-y-6 sm:p-8 print:max-w-none print:p-0 print:[--background:#ffffff] print:[--foreground:#202020] print:[--card:#ffffff] print:[--card-foreground:#202020] print:[--muted-foreground:#63665e] print:[--primary:#337418] print:[--border:#dedfd8] print:[--destructive:#b42318] print:text-foreground">
      <Card className="print:break-inside-avoid">
        <CardHeader className="gap-4 border-b">
          <div className="flex items-center gap-3 text-sm font-medium text-muted-foreground"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#202020] text-[#5dd62c]"><BrandMark className="size-7" /></span><div><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">SolarCare report</p><p className="mt-0.5 text-foreground">{report.businessName}</p></div></div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Maintenance report</h1>
          <Button variant="outline" className="h-11 w-full sm:w-fit print:hidden" onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" />Print / save as PDF</Button>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Prepared for</dt><dd className="mt-1 font-medium">{report.customerName}</dd></div>
            <div><dt className="text-muted-foreground">Service plan</dt><dd className="mt-1 font-medium">{report.planName} · Visit {report.sequenceNumber} of {report.totalVisits}</dd></div>
            <div><dt className="text-muted-foreground">Completed</dt><dd className="mt-1 font-medium">{formatDate(report.completedAt)}</dd></div>
            {report.technicianName && <div><dt className="text-muted-foreground">Technician</dt><dd className="mt-1 font-medium">{report.technicianName}</dd></div>}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle><h2>Findings</h2></CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="whitespace-pre-line text-sm leading-relaxed">{report.summary}</p>
          {issues.length > 0 && (
            <p className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm font-medium text-destructive">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {issues.length} {issues.length === 1 ? "item needs" : "items need"} attention
            </p>
          )}
        </CardContent>
      </Card>

      {report.recommendations && (
        <Card className="print:break-inside-avoid">
          <CardHeader>
            <CardTitle><h2>Recommendations</h2></CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-sm leading-relaxed">{report.recommendations}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle><h2>Inspection checklist</h2></CardTitle>
          <p className="text-sm text-muted-foreground">{report.checklist.length} items checked{issues.length > 0 ? " · Items needing attention are listed first" : ""}</p>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {orderedChecklist.map((item) => (
              <li key={item.itemKey} className="flex flex-col items-start gap-2 py-4 text-sm first:pt-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-4 print:break-inside-avoid">
                <div className="min-w-0">
                  <p className="font-medium">{labelOf(item.itemKey)}</p>
                  {item.notes && <p className="mt-1 whitespace-pre-line leading-relaxed text-muted-foreground">{item.notes}</p>}
                </div>
                <Badge className="shrink-0" variant={STATUS_BADGE[item.status]}>{CHECKLIST_STATUS_LABELS[item.status]}</Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {report.photos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle><h2>Visit photos</h2></CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {report.photos.map((photo) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={photo.id} src={photo.url} alt="Inspection photo" className="aspect-4/3 w-full rounded-lg border object-cover print:break-inside-avoid" />
            ))}
          </CardContent>
        </Card>
      )}

      {report.businessPhone && (
        <a href={`tel:${report.businessPhone}`} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border bg-card p-3 text-center text-sm text-card-foreground underline underline-offset-4">
          <Phone className="size-4 shrink-0" aria-hidden="true" />
          <span>Call {report.businessName}: {report.businessPhone}</span>
        </a>
      )}
    </main>
  );
}
