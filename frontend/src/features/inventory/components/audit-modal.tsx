"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { Modal } from "@/features/admin/components/ui/modal";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { num, rows, str } from "@/features/admin/lib/row";

interface AuditModalProps {
  onClose: () => void;
  onFixed: () => void;
}

/** Compare every unit's stock with its movement history; offers to repair any difference. */
export function AuditModal({ onClose, onFixed }: AuditModalProps) {
  const [result, setResult] = useState<{ rows: Row[]; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void adminGet("inventory/stock/audit/").then((response) => {
      if (active && response.ok) setResult({ rows: rows(response.data, "results"), message: response.message });
    });
    return () => {
      active = false;
    };
  }, []);

  const fix = async () => {
    setBusy(true);
    const response = await adminAction("POST", "inventory/stock/audit/fix/");
    setBusy(false);
    if (response.ok) onFixed();
  };

  return (
    <Modal open onClose={onClose} title="بررسی همخوانی موجودی" wide>
      {result === null && <p className="text-sm text-fg-muted">در حال بررسی...</p>}
      {result !== null && result.rows.length === 0 && <p className="rounded-xl bg-success/20 p-4 text-sm">{result.message}</p>}
      {result !== null && result.rows.length > 0 && (
        <>
          <p className="mb-3 text-sm text-fg-muted">موجودی این کالاها با مجموع حرکات ثبت‌شده‌شان برابر نیست. «اصلاح» یک حرکت جبرانی ثبت می‌کند و عدد موجودی را تغییر نمی‌دهد.</p>
          <ul className="grid grid-cols-1 gap-2">
            {result.rows.map((row) => (
              <li key={`${str(row, "product")}-${str(row, "variant")}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm">
                <span>{str(row, "title")}{str(row, "variant_label") && <span className="text-fg-muted"> — {str(row, "variant_label")}</span>}</span>
                <span className="text-xs text-fg-muted">موجودی {formatNumber(num(row, "stock"))} · طبق تاریخچه {formatNumber(num(row, "ledger"))}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-end"><Button onClick={() => void fix()} disabled={busy}>اصلاح همه</Button></div>
        </>
      )}
    </Modal>
  );
}
