import Image from "next/image";
import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/features/admin/components/admin-login-form";
import { getAdminToken } from "@/features/admin/lib/session";

export const metadata = { title: "ورود مدیر" };

export default async function AdminLoginPage() {
  if (await getAdminToken()) redirect("/admin");
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4">
      <Image src="/brand/logo.png" alt="" width={72} height={72} priority className="dark:hidden" />
      <Image src="/brand/logo-on-dark.png" alt="" width={72} height={72} priority className="hidden dark:block" />
      <h1 className="text-xl font-black">ورود به پنل مدیریت</h1>
      <AdminLoginForm />
    </main>
  );
}
