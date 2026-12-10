import type { Metadata } from "next";

import { UnsubscribeAction } from "@/features/marketing/components/unsubscribe-action";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.unsubscribeTitle, robots: { index: false, follow: false } };

export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 py-12">
      <h1 className="text-xl font-black">{strings.unsubscribeTitle}</h1>
      <p className="text-sm text-fg-muted">{strings.unsubscribeHint}</p>
      <UnsubscribeAction token={token} />
    </div>
  );
}
