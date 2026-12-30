import { VisitChecklist } from "@/components/dashboard/technician/visit-checklist";
import { requireUser } from "@/server/auth/session";

// In Next.js 16, "params" is a Promise, so the page is async and we await it.
export default async function TechnicianVisitPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;

  return <VisitChecklist visitId={id} />;
}
