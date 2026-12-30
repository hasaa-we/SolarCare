import { PlanDirectory } from "@/components/dashboard/plans/plan-directory";
import { requireOwner } from "@/server/auth/session";

export default async function PlansPage() {
  await requireOwner();

  return <PlanDirectory />;
}
