"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { PlanForm } from "@/components/dashboard/plans/plan-form";
import { PlanList } from "@/components/dashboard/plans/plan-list";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { listPlans, type PlanDto } from "@/lib/plans-api";

export function PlanDirectory() {
  const [plans, setPlans] = useState<PlanDto[] | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    listPlans().then(setPlans);
  }, []);

  function handlePlanCreated(plan: PlanDto) {
    setPlans((currentPlans) => [plan, ...(currentPlans ?? [])]);
    setIsDialogOpen(false);
  }

  return (
    <>
      <PageHeader
        title="Maintenance plans"
        description="The plans you sell to your customers."
        action={
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus aria-hidden="true" />
                Add plan
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add plan</DialogTitle>
                <DialogDescription>
                  Choose how often you visit and for how long the plan runs.
                </DialogDescription>
              </DialogHeader>
              <PlanForm onCreated={handlePlanCreated} />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <PlanList plans={plans} onChanged={() => listPlans().then(setPlans)} />
    </>
  );
}
