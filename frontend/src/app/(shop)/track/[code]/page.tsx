import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.trackParcel, robots: { index: false, follow: false } };

const trackingSchema = z.object({ url: z.string().url() });

export default async function TrackParcelPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const target = await apiGet(`/shipping/track/${encodeURIComponent(code)}/`, trackingSchema, { revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  redirect(target.url);
}
