import { notFound } from "next/navigation";

import { ReportPage } from "@/features/admin/components/report-page";
import { reportConfigs } from "@/features/admin/resources/reports";

export default async function ReportRoute({ params }: { params: Promise<{ report: string }> }) {
  const { report } = await params;
  const config = reportConfigs[report];
  if (!config) notFound();
  return <ReportPage config={config} />;
}
