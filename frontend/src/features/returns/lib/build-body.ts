import { normalizeIban } from "@/features/returns/lib/iban";
import type { ReturnFormValues } from "@/features/returns/schemas";

/** Multipart body of a new request: selected lines go as a JSON list, photos are appended by the caller. */
export function buildReturnBody(orderNumber: string, values: ReturnFormValues, photos: File[]): FormData {
  const items = values.lines
    .filter((line) => line.selected)
    .map((line) => ({ order_item: line.order_item, quantity: Number(line.quantity), reason: Number(line.reason), note: line.note }));
  const body = new FormData();
  body.set("order_number", orderNumber);
  body.set("items", JSON.stringify(items));
  body.set("note", values.note);
  body.set("refund_iban", normalizeIban(values.refund_iban));
  body.set("refund_holder", values.refund_holder);
  for (const photo of photos) body.append("photos", photo);
  return body;
}

/** True when any selected line has a reason that demands photo evidence. */
export function needsPhoto(values: Pick<ReturnFormValues, "lines">, reasonsRequiringPhoto: ReadonlySet<string>): boolean {
  return values.lines.some((line) => line.selected && reasonsRequiringPhoto.has(line.reason));
}
