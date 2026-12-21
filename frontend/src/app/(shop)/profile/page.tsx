import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProfileHeader } from "@/features/profile/components/profile-header";
import { ProfileMenu } from "@/features/profile/components/profile-menu";
import { ConsentToggle } from "@/features/marketing/components/consent-toggle";
import { getAccessToken } from "@/features/auth/lib/session";
import { userSchema } from "@/features/auth/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.profile, robots: { index: false } };

export default async function ProfilePage() {
  const token = await getAccessToken();
  if (!token) redirect("/login");
  const user = await apiGet("/accounts/me/", userSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  });
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 py-4 sm:py-8">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }]} />
      <h1 className="sr-only">{strings.profile}</h1>
      <ProfileHeader user={user} />
      <ProfileMenu />
      <ConsentToggle />
      <form action="/session/logout" method="post">
        <Button type="submit" variant="soft" className="w-full gap-2 text-danger">
          <LogOut aria-hidden className="size-5" />
          {strings.logout}
        </Button>
      </form>
    </div>
  );
}
