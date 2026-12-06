import { UserDetail } from "@/features/admin/resources/user-screens";

export const metadata = { title: "جزئیات کاربر" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <UserDetail id={(await params).id} />;
}
