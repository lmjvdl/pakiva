"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { str } from "@/features/admin/lib/row";
import { TextActionModal } from "@/features/admin/resources/community/text-action-modal";

interface ModerationActionsProps {
  row: Row;
  /** Collection endpoint, e.g. `community/reviews/`. */
  endpoint: string;
  onChanged: () => void;
}

const button = "inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs transition-colors";

/** Approve / reject (with reason) / delete for any moderated row. */
export function ModerationActions({ row, endpoint, onChanged }: ModerationActionsProps) {
  const [rejecting, setRejecting] = useState(false);
  const status = str(row, "status");
  const item = `${endpoint}${str(row, "id")}/`;

  const decide = async (decision: "approved" | "rejected", reason = "") => {
    const result = await adminAction("POST", `${item}moderate/`, { status: decision, reason });
    if (result.ok) onChanged();
    return result.ok;
  };

  return (
    <>
      {status !== "approved" && (
        <button type="button" onClick={() => void decide("approved")} className={`${button} text-success hover:bg-success/15`}><Check className="size-4" aria-hidden />تأیید</button>
      )}
      {status !== "rejected" && (
        <button type="button" onClick={() => setRejecting(true)} className={`${button} text-fg hover:bg-warning/20`}><X className="size-4" aria-hidden />رد</button>
      )}
      <ConfirmButton
        label="حذف" title="حذف مورد" message="این مورد برای همیشه حذف می‌شود. آیا مطمئن هستید؟" className={`${button} text-danger hover:bg-danger/10`}
        onConfirm={async () => { const result = await adminAction("DELETE", item); if (result.ok) onChanged(); }}
      />
      <TextActionModal open={rejecting} onClose={() => setRejecting(false)} title="رد کردن" label="دلیل رد (برای نویسنده نمایش داده می‌شود)" submitLabel="رد کردن" onSubmit={(reason) => decide("rejected", reason)} />
    </>
  );
}
