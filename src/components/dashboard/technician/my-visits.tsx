"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Wrench } from "lucide-react";
import { VisitGroups } from "@/components/dashboard/technician/visit-groups";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listMyVisits, type VisitDto } from "@/lib/visits-api";

export function MyVisits() {
  const [visits, setVisits] = useState<VisitDto[] | null>(null);

  useEffect(() => { void listMyVisits().then(setVisits); }, []);

  if (visits === null) return <div role="status" aria-label="Loading your visits" className="space-y-3"><span className="sr-only">Loading your visits...</span>{[0, 1].map((index) => <div key={index} className="h-24 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />)}</div>;

  const sections = [
    { title: "In progress", visits: visits.filter((visit) => visit.status === "IN_PROGRESS") },
    { title: "Assigned", visits: visits.filter((visit) => visit.status === "ASSIGNED") },
  ];

  return (
    <div className="space-y-8">
      {sections.every((section) => section.visits.length === 0) && <EmptyState icon={Wrench} title="No visits to work on." description="Your assigned visits will appear here." />}
      {sections.map((section) => (
        <section key={section.title} aria-label={section.title} className="space-y-3">
          <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl border bg-card text-primary">{section.title === "In progress" ? <Clock3 className="size-4" aria-hidden="true" /> : <Wrench className="size-4" aria-hidden="true" />}</span><h2 className="font-semibold">{section.title}</h2><Badge variant="secondary" className="rounded-full tabular-nums">{section.visits.length}</Badge><span className="h-px flex-1 bg-border" aria-hidden="true" /></div>
          {section.visits.length ? <VisitGroups visits={section.visits} /> : <p className="text-sm text-muted-foreground">No {section.title.toLowerCase()} visits.</p>}
        </section>
      ))}
      <Button asChild variant="outline" className="h-12 w-full justify-between rounded-xl sm:w-auto"><Link href="/technician/logs">Completed visit logs<ArrowRight className="size-4" aria-hidden="true" /></Link></Button>
    </div>
  );
}
