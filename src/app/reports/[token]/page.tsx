import type { Metadata } from "next";
import { PublicReportView } from "@/components/reports/public-report-view";

// PUBLIC page: no sign-in. It must never be indexed by search engines, and the browser must
// not send this secret address to other sites as a "referrer".
export const metadata: Metadata = {
  title: "Maintenance report",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// In Next.js 16, "params" is a Promise, so the page is async and we await it.
export default async function ReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  return <PublicReportView token={token} />;
}
