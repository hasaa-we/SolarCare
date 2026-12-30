import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SystemForm } from "@/components/dashboard/systems/system-form";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/server/auth/session";

export default async function NewSystemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;

  return (
    <>
      <PageHeader
        title="Add solar system"
        description="Record the equipment installed at this customer's home."
        action={
          <Button asChild variant="outline">
            <Link href={`/customers/${id}`}>
              <ArrowLeft aria-hidden="true" />
              Back to customer
            </Link>
          </Button>
        }
      />
      <SystemForm customerId={id} />
    </>
  );
}
