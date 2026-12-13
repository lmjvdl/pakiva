import { UserRound } from "lucide-react";

import { toPersianDigits } from "@/lib/format";
import type { User } from "@/features/auth/schemas";

const initialOf = (user: User): string => (user.first_name || user.last_name).trim().charAt(0);

/** Hero card with avatar, full name and mobile number. */
export function ProfileHeader({ user }: { user: User }) {
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
  const initial = initialOf(user);
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-surface-raised p-5 shadow-card">
      <div aria-hidden className="absolute inset-x-0 top-0 h-20 bg-primary-soft" />
      <div className="relative flex items-center gap-4 pt-6">
        <span className="grid size-16 shrink-0 place-items-center rounded-full border-4 border-surface-raised bg-primary text-2xl font-black text-primary-fg shadow-card">
          {initial || <UserRound aria-hidden className="size-7" />}
        </span>
        <div className="min-w-0">
          {fullName ? <h2 className="truncate text-lg font-black">{fullName}</h2> : null}
          {user.mobile ? (
            <p dir="ltr" className="text-start text-sm text-fg-muted">{toPersianDigits(user.mobile)}</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
