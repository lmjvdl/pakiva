import { SurveyEditor } from "@/features/admin/resources/community/survey-editor";

export const metadata = { title: "ویرایش نظرسنجی" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <SurveyEditor id={(await params).id} />;
}
