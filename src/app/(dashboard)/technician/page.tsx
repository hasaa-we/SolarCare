import { MyVisits } from "@/components/dashboard/technician/my-visits";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/server/auth/session";

export default async function TechnicianPage() {
  await requireUser();

  return (
    <>
      <PageHeader title="My visits" description="Visits assigned to you." />
      <MyVisits />
    </>
  );
}
