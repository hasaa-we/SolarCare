import { VisitLogs } from "@/components/dashboard/technician/visit-logs";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";

export default async function TechnicianLogsPage() {
  const user = await requireUser();
  if (user.role !== "TECHNICIAN") redirect("/dashboard");
  return <><PageHeader title="Visit logs" description="Completed work, grouped by customer." /><VisitLogs /></>;
}
