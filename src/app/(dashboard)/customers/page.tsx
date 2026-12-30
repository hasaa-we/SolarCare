import { CustomerDirectory } from "@/components/dashboard/customers/customer-directory";
import { requireOwner } from "@/server/auth/session";

export default async function CustomersPage() {
  await requireOwner();

  return <CustomerDirectory />;
}
