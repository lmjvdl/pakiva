"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/features/admin/components/ui/modal";

interface ConfirmButtonProps {
  label: ReactNode;
  title: string;
  message: string;
  onConfirm: () => Promise<void> | void;
  className?: string;
}

/** Destructive action guarded by a confirmation dialog. */
export function ConfirmButton({ label, title, message, onConfirm, className }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className ?? "rounded-lg px-2 py-1 text-xs text-danger hover:bg-danger/10"}>{label}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <p className="mb-5 text-sm text-fg-muted">{message}</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>انصراف</Button>
          <Button onClick={confirm} disabled={busy} className="bg-danger hover:bg-danger">تأیید</Button>
        </div>
      </Modal>
    </>
  );
}
