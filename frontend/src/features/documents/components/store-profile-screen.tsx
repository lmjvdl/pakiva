"use client";

import { useEffect, useState } from "react";

import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { adminGet, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";

const fields: FieldDef[] = [
  { name: "logo", label: "لوگو", kind: "image", hint: "روی سربرگ چاپی (سیاه و سفید) نمایش داده می‌شود. تصویر ساده و پررنگ بهترین نتیجه را می‌دهد." },
  { name: "name", label: "نام فروشگاه (برند)", kind: "text" },
  { name: "legal_name", label: "نام حقوقی (برای فاکتور رسمی)", kind: "text" },
  { name: "phone", label: "تلفن", kind: "text", ltr: true },
  { name: "website", label: "وب‌سایت", kind: "text", ltr: true },
  { name: "address", label: "نشانی", kind: "text", span: 2 },
  { name: "postal_code", label: "کد پستی", kind: "text", ltr: true },
  { name: "economic_code", label: "کد اقتصادی", kind: "text", ltr: true },
  { name: "national_id", label: "شناسه ملی", kind: "text", ltr: true },
  { name: "registration_number", label: "شماره ثبت", kind: "text", ltr: true },
  { name: "contract_terms", label: "بندهای قرارداد اقساطی", kind: "textarea", span: 2, hint: "هر بند در یک خط. خالی بگذارید تا بندهای پیش‌فرض چاپ شود." },
  { name: "footer_note", label: "متن پایین برگه", kind: "text", span: 2 },
];

/** Shop identity printed on every invoice and installment contract sheet. */
export function StoreProfileScreen() {
  const [row, setRow] = useState<Row | null>(null);
  useEffect(() => {
    let active = true;
    void adminGet("documents/store-profile/").then((result) => active && result.ok && setRow(result.data));
    return () => {
      active = false;
    };
  }, []);
  return (
    <div>
      <PageHeader title="مشخصات فروشگاه (سربرگ)" description="این اطلاعات بالای فاکتور و برگه‌ی قرارداد اقساطی چاپ می‌شود. حساب‌های بانکی چاپی را از صفحه‌ی «حساب‌های بانکی» انتخاب کنید." />
      {row && <ResourceForm fields={fields} endpoint="documents/store-profile/" row={row} submit={{ method: "PUT", path: "documents/store-profile/" }} onSaved={setRow} />}
    </div>
  );
}
