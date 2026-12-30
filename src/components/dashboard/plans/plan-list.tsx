"use client";

import { PlanCard } from "@/components/dashboard/plans/plan-card";
import { EmptyState } from "@/components/layout/empty-state";
import type { PlanDto } from "@/lib/plans-api";

export function PlanList({ plans, onChanged }: { plans: PlanDto[] | null; onChanged: () => void }) {
  if (plans === null) {
    return (
      <div role="status" aria-label="Loading plans">
        <span className="sr-only">Loading plans...</span>
        <div aria-hidden="true" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-80 animate-pulse rounded-3xl bg-muted motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    );
  }

  if (plans.length === 0) {
    return <EmptyState title="No plans yet." description="Create the first plan you want to sell." />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {plans.map((plan, index) => (
        <div
          key={plan.id}
          className={`h-full transition-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 ${
            index === 1 ? "motion-safe:delay-75" : index > 1 ? "motion-safe:delay-150" : ""
          }`}
        >
          <PlanCard plan={plan} onChanged={onChanged} />
        </div>
      ))}
    </div>
  );
}
