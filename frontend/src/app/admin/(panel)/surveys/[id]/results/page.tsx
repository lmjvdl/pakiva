import { SurveyResultsScreen } from "@/features/admin/resources/community/survey-screens";

export const metadata = { title: "نتایج نظرسنجی" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <SurveyResultsScreen id={(await params).id} />;
}
