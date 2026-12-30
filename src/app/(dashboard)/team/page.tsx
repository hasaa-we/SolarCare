import { TeamView } from "@/components/dashboard/team/team-view";
import { requireOwner } from "@/server/auth/session";

export default async function TeamPage() {
  await requireOwner();

  return <TeamView />;
}
