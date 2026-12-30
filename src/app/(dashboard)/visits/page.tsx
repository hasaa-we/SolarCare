import { VisitList } from "@/components/dashboard/visits/visit-list";
import { PageHeader } from "@/components/layout/page-header";
import { requireOwner } from "@/server/auth/session";

export default async function VisitsPage() {
  await requireOwner();

  return (
    <>
      <PageHeader title="Visits" description="Scheduled maintenance visits and who does them." />
      <VisitList />
    </>
  );
}
