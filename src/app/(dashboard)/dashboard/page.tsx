import { StatsGrid } from "@/components/dashboard/overview/stats-grid";
import { EquipmentMonitoring } from "@/components/dashboard/overview/equipment-monitoring";
import { PageHeader } from "@/components/layout/page-header";
import { requireOwner } from "@/server/auth/session";

export default async function DashboardPage() {
  await requireOwner(); // technicians are sent to /technician

  return (
    <>
      <PageHeader title="Overview" description="Your visits, plans and recurring revenue." />
      <StatsGrid />
      <EquipmentMonitoring />
    </>
  );
}
