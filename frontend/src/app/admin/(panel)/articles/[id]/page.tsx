import { ArticleEditor } from "@/features/admin/resources/articles";

export const metadata = { title: "ویرایش مقاله" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ArticleEditor id={(await params).id} />;
}
