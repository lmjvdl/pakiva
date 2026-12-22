"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";

import { listHref } from "@/features/admin/lib/list-url";

const subscribe = () => () => undefined;

/** Link back to a list that reopens it on the page and filters the admin left it with. */
export function ListLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const target = useSyncExternalStore(subscribe, () => listHref(href), () => href);
  return <Link href={target} {...props} />;
}
