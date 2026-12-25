import Image from "next/image";
import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/features/admin/components/admin-login-form";
import { KitchenScene } from "@/features/admin/components/login/kitchen-scene";
import { getCurrentStaff } from "@/features/admin/lib/current-staff";

export const metadata = { title: "ورود مدیر" };

/** Two halves: the form, and a gold kitchen wall (a band above the form on phones) whose lamp lights up while signing in. */
export default async function AdminLoginPage() {
  if (await getCurrentStaff()) redirect("/admin");
  return (
    <main className="group/login flex min-h-dvh flex-col bg-surface lg:grid lg:grid-cols-[minmax(24rem,2fr)_3fr]">
      <div className="flex h-44 items-end overflow-hidden bg-primary px-6 pt-0 sm:h-60 lg:order-2 lg:h-auto lg:px-[8%] lg:pb-0">
        <div className="mx-auto h-full w-full max-w-3xl lg:h-[78%]"><KitchenScene /></div>
      </div>
      <div className="flex flex-1 flex-col justify-start px-6 py-8 sm:items-center lg:justify-center">
        <div className="w-full sm:max-w-sm">
          <Image src="/brand/logo.png" alt="" width={64} height={64} priority className="dark:hidden" />
          <Image src="/brand/logo-on-dark.png" alt="" width={64} height={64} priority className="hidden dark:block" />
          <h1 className="mt-4 text-2xl font-black">ورود به هوم‌پلاس</h1>
          <p className="mt-1 mb-6 text-sm text-fg-muted">پنل مدیریت فروشگاه</p>
          <AdminLoginForm />
        </div>
      </div>
    </main>
  );
}
