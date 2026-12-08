"use client";

import { Store } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { bool, record, rows, str } from "@/features/admin/lib/row";
import { ModerationActions } from "@/features/admin/resources/community/moderation-actions";
import { statusBadge } from "@/features/admin/resources/community/moderation-queue";
import { TextActionModal } from "@/features/admin/resources/community/text-action-modal";
import { formatDateTime } from "@/lib/format";

interface QuestionDetailModalProps {
  questionId: string | null;
  onClose: () => void;
  onChanged: () => void;
}

/** One question with all its answers: moderate each answer and post the store's official answer. */
export function QuestionDetailModal({ questionId, onClose, onChanged }: QuestionDetailModalProps) {
  const [question, setQuestion] = useState<Row | null>(null);
  const [answering, setAnswering] = useState(false);

  useEffect(() => {
    if (!questionId) return;
    let active = true;
    void adminGet(`community/questions/${questionId}/`).then((result) => active && result.ok && setQuestion(result.data));
    return () => { active = false; };
  }, [questionId]);

  const refresh = async () => {
    if (!questionId) return;
    const result = await adminGet(`community/questions/${questionId}/`);
    if (result.ok) setQuestion(result.data);
    onChanged();
  };

  return (
    <Modal open={questionId !== null} onClose={onClose} title="پرسش و پاسخ‌ها" wide>
      {question && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-surface-sunken p-3">
            <p className="mb-1 text-xs text-fg-muted">{str(record(question, "product"), "title")} · <span dir="ltr">{str(record(question, "user"), "mobile")}</span> · {formatDateTime(str(question, "created_at"))}</p>
            <p className="text-sm leading-7 whitespace-pre-line">{str(question, "body")}</p>
          </div>
          <ul className="flex flex-col gap-2">
            {rows(question, "answers").map((answer) => (
              <li key={str(answer, "id")} className="flex flex-col gap-2 rounded-xl border border-border p-3">
                <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                  {bool(answer, "is_staff") ? <span className="inline-flex items-center gap-1 text-primary-ink"><Store className="size-4" aria-hidden />پاسخ رسمی</span> : <span dir="ltr" className="font-mono">{str(record(answer, "user"), "mobile")}</span>}
                  <span>{formatDateTime(str(answer, "created_at"))}</span>
                  <span className="ms-auto">{statusBadge(answer)}</span>
                </p>
                <p className="text-sm leading-7 whitespace-pre-line">{str(answer, "body")}</p>
                <div className="flex flex-wrap justify-end gap-1"><ModerationActions row={answer} endpoint="community/answers/" onChanged={() => void refresh()} /></div>
              </li>
            ))}
          </ul>
          <Button onClick={() => setAnswering(true)} className="self-start"><Store className="size-4" aria-hidden />پاسخ رسمی فروشگاه</Button>
          <TextActionModal
            open={answering} onClose={() => setAnswering(false)} title="پاسخ رسمی فروشگاه" label="متن پاسخ (بلافاصله منتشر می‌شود)" submitLabel="ثبت پاسخ"
            onSubmit={async (body) => { const result = await adminAction("POST", `community/questions/${questionId}/answer/`, { body }); if (result.ok) await refresh(); return result.ok; }}
          />
        </div>
      )}
    </Modal>
  );
}
