"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { VisitGroups } from "@/components/dashboard/technician/visit-groups";
import { EmptyState } from "@/components/layout/empty-state";
import { listMyVisits, type VisitDto } from "@/lib/visits-api";

export function VisitLogs() {
  const [visits, setVisits] = useState<VisitDto[] | null>(null);
  useEffect(() => { void listMyVisits().then(setVisits); }, []);
  if (visits === null) return <div role="status" aria-label="Loading visit logs" className="space-y-3"><span className="sr-only">Loading visit logs...</span>{[0, 1].map((index) => <div key={index} className="h-24 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />)}</div>;
  const completed = visits.filter((visit) => visit.status === "COMPLETED");
  if (!completed.length) return <EmptyState icon={ClipboardCheck} title="No completed visits yet." description="Completed visits will appear here by customer." />;
  return <VisitGroups visits={completed} onDeleted={(id) => setVisits((current) => current?.filter((visit) => visit.id !== id) ?? null)} />;
}
