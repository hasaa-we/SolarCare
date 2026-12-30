"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardCheck, FilePenLine, MapPin, Minus, Phone, Play } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { MonitoringSetup } from "@/components/dashboard/systems/monitoring-setup";
import { PhotoPicker } from "@/components/dashboard/technician/photo-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CHECKLIST_ITEMS,
  CHECKLIST_STATUSES,
  CHECKLIST_STATUS_LABELS,
  type ChecklistStatus,
} from "@/lib/checklist";
import { completeVisit, getVisit, getVisitRecord, startVisit, updateVisitRecord, type VisitDto, type VisitRecordDto } from "@/lib/visits-api";
import { VISIT_STATUS_BADGE, VISIT_STATUS_LABELS, formatDate } from "@/lib/visits";
import { completeVisitSchema } from "@/server/validators/visit";

type Answers = Record<string, { status?: ChecklistStatus; notes: string }>;

export function VisitChecklist({ visitId }: { visitId: string }) {
  // undefined = still loading, null = not found
  const [visit, setVisit] = useState<VisitDto | null | undefined>(undefined);
  const [answers, setAnswers] = useState<Answers>({});
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [busy, setBusy] = useState(false);
  const [record, setRecord] = useState<VisitRecordDto | null>(null);
  const [editingCompleted, setEditingCompleted] = useState(false);

  useEffect(() => {
    getVisit(visitId).then(setVisit);
  }, [visitId]);

  useEffect(() => {
    if (visit?.status !== "COMPLETED") return;
    getVisitRecord(visitId).then((result) => {
      if (result.ok) setRecord(result.data);
    });
  }, [visit?.status, visitId]);

  if (visit === undefined) {
    return (
      <div role="status" aria-label="Loading visit" className="mx-auto max-w-xl space-y-4">
        <span className="sr-only">Loading visit...</span>
        <div aria-hidden="true" className="h-20 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        {[0, 1, 2].map((index) => (
          <div key={index} aria-hidden="true" className="h-32 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        ))}
      </div>
    );
  }

  if (visit === null) {
    return (
      <div className="space-y-2">
        <p className="font-medium">Visit not found.</p>
        <Link href="/technician" className="text-sm underline">
          Back to my visits
        </Link>
      </div>
    );
  }

  const answered = CHECKLIST_ITEMS.filter((item) => answers[item.key]?.status).length;

  function setStatus(key: string, status: ChecklistStatus) {
    setAnswers((current) => ({ ...current, [key]: { notes: current[key]?.notes ?? "", status } }));
  }

  function setNotes(key: string, notes: string) {
    setAnswers((current) => ({ ...current, [key]: { status: current[key]?.status, notes } }));
  }

  async function handleStart() {
    setBusy(true);
    const result = await startVisit(visitId);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setVisit(result.data);
  }

  async function handleComplete() {
    if (answered < CHECKLIST_ITEMS.length) {
      toast.error(`Answer every item (${CHECKLIST_ITEMS.length - answered} left)`);
      return;
    }
    const missingNote = CHECKLIST_ITEMS.find(
      (item) => answers[item.key]?.status === "ISSUE" && !answers[item.key]?.notes.trim(),
    );
    if (missingNote) {
      toast.error(`Add a note for: ${missingNote.label}`);
      return;
    }

    const parsed = completeVisitSchema.safeParse({
      results: CHECKLIST_ITEMS.map((item) => ({
        itemKey: item.key,
        status: answers[item.key]?.status,
        notes: answers[item.key]?.notes || undefined,
      })),
      summary,
      recommendations: recommendations || undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setBusy(true);
    const result = editingCompleted ? await updateVisitRecord(visitId, parsed.data) : await completeVisit(visitId, parsed.data);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setVisit(result.data);
    if (editingCompleted) {
      setEditingCompleted(false);
      const updated = await getVisitRecord(visitId);
      if (updated.ok) setRecord(updated.data);
      toast.success("Visit record updated");
    } else {
      toast.success("Visit completed");
    }
  }

  function beginEdit() {
    if (!record?.canEdit) return;
    setAnswers(Object.fromEntries(record.results.map((item) => [item.itemKey, { status: item.status, notes: item.notes }])));
    setSummary(record.summary);
    setRecommendations(record.recommendations);
    setEditingCompleted(true);
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <Link href={visit.status === "COMPLETED" ? "/technician/logs" : "/technician"} className="inline-flex min-h-11 items-center gap-2 rounded-full border bg-card px-4 text-sm font-medium text-muted-foreground transition-shadow duration-300 hover:text-foreground hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">
        <ArrowLeft className="size-4" aria-hidden="true" />
        {visit.status === "COMPLETED" ? "Back to logs" : "Back to my visits"}
      </Link>

      <PageHeader
        title={visit.customerName}
        description={`${visit.planName}, visit ${visit.sequenceNumber} of ${visit.totalVisits}, due ${formatDate(visit.dueDate)}`}
        action={<Badge variant={VISIT_STATUS_BADGE[visit.status]}>{VISIT_STATUS_LABELS[visit.status]}</Badge>}
      />
      <div className="grid gap-3 rounded-2xl border bg-card/70 p-4 text-sm empty:hidden sm:grid-cols-2">
        {visit.customerPhone && (
          <a href={`tel:${visit.customerPhone}`} className="inline-flex min-h-12 items-center gap-3 rounded-xl border bg-background/60 px-3 font-medium transition-shadow duration-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">
            <Phone className="size-4 text-primary" aria-hidden="true" />Call customer
          </a>
        )}
        {visit.customerAddress && (
          <p className="flex min-h-12 items-center gap-3 rounded-xl bg-muted/40 px-3 py-2 whitespace-pre-line text-muted-foreground"><MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />{visit.customerAddress}</p>
        )}
      </div>

      {(visit.status === "ASSIGNED" || visit.status === "IN_PROGRESS") && <MonitoringSetup systemId={visit.systemId} />}
      {visit.status === "ASSIGNED" && (
        <Button className="h-12 w-full gap-2 rounded-xl text-base shadow-sm transition-[box-shadow,translate] duration-300 hover:shadow-md motion-safe:active:translate-y-px motion-reduce:transition-none" onClick={handleStart} disabled={busy}>
          <Play className="size-4" aria-hidden="true" />
          Start visit
        </Button>
      )}

      {visit.status === "COMPLETED" && (
        <Card className="rounded-2xl border border-primary/20 bg-primary/5 shadow-none ring-0">
          <CardContent className="space-y-3">
            <p className="inline-flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5 text-primary" aria-hidden="true" />Visit completed</p>
            <p className="text-sm leading-6 text-muted-foreground">{visit.summary}</p>
            {record?.recommendations && <p className="text-sm leading-6 text-muted-foreground"><span className="font-medium text-foreground">Recommendations:</span> {record.recommendations}</p>}
            {record && !editingCompleted && <div className="flex flex-wrap gap-2 pt-2">{record.canEdit ? <Button type="button" variant="outline" className="h-12" onClick={beginEdit}><FilePenLine className="size-4" aria-hidden="true" />Edit visit</Button> : <p className="text-xs text-muted-foreground">A customer report has been created, so this visit is locked.</p>}</div>}
          </CardContent>
        </Card>
      )}

      {visit.status === "COMPLETED" && record && !editingCompleted && (
        <Card className="rounded-2xl border bg-card shadow-none ring-0">
          <CardContent className="space-y-3">
            <h2 className="font-semibold">Checklist record</h2>
            {CHECKLIST_ITEMS.map((item) => {
              const answer = record.results.find((result) => result.itemKey === item.key);
              return <div key={item.key} className="flex flex-wrap items-start justify-between gap-2 border-t pt-3 text-sm"><span className="font-medium">{item.label}</span><span className="text-muted-foreground">{answer ? CHECKLIST_STATUS_LABELS[answer.status] : "Not recorded"}{answer?.notes ? ` · ${answer.notes}` : ""}</span></div>;
            })}
          </CardContent>
        </Card>
      )}

      {visit.status === "COMPLETED" && !editingCompleted && <Card className="rounded-2xl border py-0 shadow-sm ring-0"><CardContent className="p-4 sm:p-5"><PhotoPicker visitId={visitId} readOnly /></CardContent></Card>}

      {(visit.status === "IN_PROGRESS" || editingCompleted) && (
        <>
          <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"><ClipboardCheck className="size-5" aria-hidden="true" /></span><div><p className="font-semibold tracking-tight">Inspection checklist</p><p id="checklist-progress" className="mt-0.5 text-xs text-muted-foreground" aria-live="polite">{answered} of {CHECKLIST_ITEMS.length} answered</p></div></div>
              <span className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold tabular-nums text-primary">{answered}/{CHECKLIST_ITEMS.length}</span>
            </div>
            <progress
              aria-labelledby="checklist-progress"
              value={answered}
              max={CHECKLIST_ITEMS.length}
              className="block h-2.5 w-full overflow-hidden rounded-full bg-muted accent-primary [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-300 motion-reduce:[&::-webkit-progress-value]:transition-none"
            />
          </div>

          <div className="space-y-3">
            {CHECKLIST_ITEMS.map((item) => {
              const answer = answers[item.key];
              const issue = answer?.status === "ISSUE";
              const showNotes = issue || expandedNotes[item.key];
              return (
                <Card key={item.key} className={`rounded-2xl border py-0 shadow-sm ring-0 transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none ${issue ? "border-destructive/35" : answer?.status ? "border-primary/25" : "border-border/80"}`}>
                  <CardContent className="space-y-4 p-4 sm:p-5">
                    <p id={`${item.key}-label`} className="flex items-start gap-2.5 font-medium leading-6"><span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${issue ? "bg-destructive/10 text-destructive" : answer?.status ? "bg-primary/15 text-primary" : "border border-border text-muted-foreground"}`}>{answer?.status && (issue ? <AlertTriangle className="size-3" aria-hidden="true" /> : <Check className="size-3" aria-hidden="true" />)}</span>{item.label}</p>
                    <div role="group" aria-labelledby={`${item.key}-label`} className="grid grid-cols-3 gap-2">
                      {CHECKLIST_STATUSES.map((status) => (
                        <Button
                          key={status}
                          type="button"
                          className="h-12 gap-1.5 rounded-xl text-sm shadow-none transition-[box-shadow,translate] duration-200 aria-pressed:shadow-sm motion-safe:active:translate-y-px motion-reduce:transition-none"
                          aria-pressed={answer?.status === status}
                          disabled={busy}
                          variant={
                            answer?.status === status
                              ? status === "ISSUE"
                                ? "destructive"
                                : "default"
                              : "outline"
                          }
                          onClick={() => setStatus(item.key, status)}
                        >
                          {status === "ISSUE" ? <AlertTriangle className="size-3.5" aria-hidden="true" /> : status === "OK" ? <Check className="size-3.5" aria-hidden="true" /> : <Minus className="size-3.5" aria-hidden="true" />}{CHECKLIST_STATUS_LABELS[status]}
                        </Button>
                      ))}
                    </div>
                    {!issue && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-12 gap-2 rounded-xl px-3 text-muted-foreground hover:text-foreground"
                        aria-expanded={!!showNotes}
                        aria-controls={`${item.key}-notes`}
                        disabled={busy}
                        onClick={() => setExpandedNotes((current) => ({ ...current, [item.key]: !current[item.key] }))}
                      >
                        <FilePenLine className="size-4" aria-hidden="true" />{showNotes ? "Hide note" : answer?.notes ? "Show note" : "Add note"}
                      </Button>
                    )}
                    {showNotes && (
                      <div className="space-y-2 rounded-xl border bg-muted/20 p-3 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
                        <Label htmlFor={`${item.key}-notes`}>
                          {issue ? "Notes (required for Issue)" : "Notes (optional)"}
                        </Label>
                        <Textarea
                          id={`${item.key}-notes`}
                          className="min-h-28 rounded-xl bg-background/60 text-base sm:text-sm"
                          required={issue}
                          disabled={busy}
                          value={answer?.notes ?? ""}
                          onChange={(event) => setNotes(item.key, event.target.value)}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {visit.status === "IN_PROGRESS" && <Card className="rounded-2xl border py-0 shadow-sm ring-0">
            <CardContent className="p-4 sm:p-5">
              <PhotoPicker key={visitId} visitId={visitId} />
            </CardContent>
          </Card>}

          <Card className="rounded-2xl border py-0 shadow-sm ring-0">
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="flex items-center gap-3 border-b pb-4"><span className="flex size-10 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]"><FilePenLine className="size-5" aria-hidden="true" /></span><div><p className="font-semibold tracking-tight">Your findings</p><p className="mt-0.5 text-xs text-muted-foreground">Leave a clear record of the work.</p></div></div>
              <Label htmlFor="visit-summary">Summary (required)</Label>
              <Textarea
                id="visit-summary"
                className="min-h-28 rounded-xl bg-background/60 text-base sm:text-sm"
                disabled={busy}
                placeholder="Summary of the visit (required)"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
              />
              <Label htmlFor="visit-recommendations">Recommendations (optional)</Label>
              <Textarea
                id="visit-recommendations"
                className="min-h-24 rounded-xl bg-background/60 text-base sm:text-sm"
                disabled={busy}
                placeholder="Recommendations for the customer (optional)"
                value={recommendations}
                onChange={(event) => setRecommendations(event.target.value)}
              />
            </CardContent>
          </Card>

          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
            {editingCompleted && <Button type="button" variant="ghost" className="mb-2 h-12 w-full" disabled={busy} onClick={() => setEditingCompleted(false)}>Cancel editing</Button>}
            <Button className="group/complete h-12 w-full gap-2 rounded-xl text-base shadow-sm transition-shadow duration-300 hover:shadow-md motion-reduce:transition-none" onClick={handleComplete} disabled={busy}>
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {busy ? "Saving..." : editingCompleted ? "Save changes" : "Complete visit"}
              <ArrowRight className="ml-auto size-4 transition-transform duration-300 motion-safe:group-hover/complete:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
