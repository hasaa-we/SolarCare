import { SystemList } from "@/components/dashboard/systems/system-list";
import { PageHeader } from "@/components/layout/page-header";

import { requireOwner } from "@/server/auth/session";

export default async function SystemsPage() {
  await requireOwner();

  return (
    <>
      <PageHeader title="Systems" description="All installed solar systems." />
      <SystemList />
    </>
  );
}
