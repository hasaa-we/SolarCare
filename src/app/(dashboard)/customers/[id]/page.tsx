import { CustomerDetails } from "@/components/dashboard/customers/customer-details";
import { requireOwner } from "@/server/auth/session";

// In Next.js 16, "params" is a Promise, so the page is async and we await it.
export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;

  return <CustomerDetails id={id} />;
}
