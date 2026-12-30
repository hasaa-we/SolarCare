import { RenewalList } from "@/components/dashboard/renewals/renewal-list";
import { PageHeader } from "@/components/layout/page-header";
import { requireOwner } from "@/server/auth/session";

export default async function RenewalsPage() {
  await requireOwner();

  return (
    <>
      <PageHeader title="Renewals" description="Plans that are about to expire, or already have." />
      <RenewalList />
    </>
  );
}
