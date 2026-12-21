export const unitStatusOptions = [
  { value: "in_stock", label: "در انبار" },
  { value: "sold", label: "فروخته‌شده" },
  { value: "defective", label: "معیوب" },
  { value: "written_off", label: "خارج‌شده از انبار" },
];

export interface UnitAction {
  path: string;
  label: string;
}

/** Status changes offered for a unit (mirrors the backend rules). */
export const unitActions: Record<string, UnitAction[]> = {
  in_stock: [{ path: "defective", label: "معیوب شد" }, { path: "write-off", label: "خروج (مفقودی/اسقاط)" }],
  defective: [{ path: "repair", label: "تعمیر شد و قابل فروش است" }, { path: "write-off", label: "خروج (اسقاط)" }],
  sold: [{ path: "reinstate", label: "برگشت از مشتری (موجودی از مسیر مرجوعی برگشته)" }],
};
