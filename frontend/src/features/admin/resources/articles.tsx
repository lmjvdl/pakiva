"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { notify } from "@/lib/api/client";
import { formatDateTime, formatNumber } from "@/lib/format";
import { ListLink } from "@/features/admin/components/ui/list-link";
import { applyServerErrors } from "@/features/admin/lib/apply-server-errors";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { FieldRenderer } from "@/features/admin/components/forms/field-renderer";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { Card } from "@/features/admin/components/ui/card";
import type { Column } from "@/features/admin/components/ui/data-table";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { buildSchema, toFormValues, toPayload, type FieldDef, type FormValues } from "@/features/admin/lib/fields";
import { listHref } from "@/features/admin/lib/list-url";
import { num, str } from "@/features/admin/lib/row";

const fields: FieldDef[] = [
  { name: "title", label: "عنوان مقاله", kind: "text", required: true, span: 2 },
  { name: "slug", label: "نامک (slug)", kind: "text", required: true, ltr: true },
  { name: "tags", label: "برچسب‌ها (با ویرگول جدا کنید)", kind: "tags" },
  { name: "excerpt", label: "خلاصه (خالی = خودکار)", kind: "text", span: 2 },
  { name: "cover", label: "تصویر شاخص", kind: "image" },
  { name: "cover_alt", label: "متن جایگزین تصویر", kind: "text" },
  { name: "related_products", label: "محصولات مرتبط (در انتهای مقاله)", kind: "multiselect", span: 2, optionsFrom: { path: "catalog/products/", labelKey: "title" } },
  { name: "meta_title", label: "عنوان سئو", kind: "text", span: 2 },
  { name: "meta_description", label: "توضیحات سئو", kind: "textarea", span: 2 },
  { name: "source", label: "کد JSX مقاله", kind: "textarea", ltr: true, span: 2, hint: "یا فایل jsx/tsx را در کادر پایین بارگذاری کنید. فقط تگ‌ها و کامپوننت‌های مجاز پذیرفته می‌شوند؛ کد اجرا نمی‌شود." },
  { name: "source_file", label: "بارگذاری فایل JSX / TSX", kind: "file", span: 2 },
];

const STARTER = `export default function Article() {
  return (
    <>
      <p>مقدمه‌ی مقاله...</p>
      <h2>سرفصل اول</h2>
      <p>متن با <strong>تأکید</strong> و <a href="/category/example">لینک داخلی</a>.</p>
      <Callout type="info"><p>یک نکته‌ی مهم.</p></Callout>
      <ProductCard slug="product-slug" />
      <h2>سؤالات متداول</h2>
      <FaqItem question="یک سؤال؟"><p>پاسخ.</p></FaqItem>
    </>
  );
}
`;

const statusTone = { published: "success", draft: "neutral" } as const;

export function ArticlesScreen() {
  const router = useRouter();
  const columns: Column[] = [
    { key: "title", label: "عنوان", render: (r) => <span className="font-medium">{str(r, "title")}</span> },
    { key: "status", label: "وضعیت", render: (r) => <ToneBadge tone={statusTone[str(r, "status") as keyof typeof statusTone] ?? "neutral"}>{str(r, "status") === "published" ? "منتشرشده" : "پیش‌نویس"}</ToneBadge> },
    { key: "reading_minutes", label: "مطالعه", render: (r) => `${formatNumber(num(r, "reading_minutes"))} دقیقه` },
    { key: "published_at", label: "انتشار", render: (r) => (str(r, "published_at") ? formatDateTime(str(r, "published_at")) : "—") },
  ];
  return (
    <div>
      <PageHeader title="مقالات" description="مقاله‌های سئو را با کد JSX بنویسید یا فایل آن را بارگذاری کنید." actions={<Link href="/admin/articles/new" className="transition-smooth flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-strong"><Plus className="size-4" />مقاله‌ی جدید</Link>} />
      <ResourceList endpoint="content/articles/" columns={columns} searchable onRowClick={(row) => router.push(`/admin/articles/${str(row, "id")}`)} />
    </div>
  );
}

export function ArticleEditor({ id }: { id: string | null }) {
  const router = useRouter();
  const [row, setRow] = useState<Row | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void adminGet(`content/articles/${id}/`).then((r) => active && (r.ok ? setRow(r.data) : notify(r)));
    return () => {
      active = false;
    };
  }, [id, version]);

  if (id && !row) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  return <ArticleForm key={`${id}-${version}`} id={id} row={row} onChanged={() => setVersion((v) => v + 1)} onSaved={() => router.push(listHref("/admin/articles"))} />;
}

function ArticleForm({ id, row, onChanged, onSaved }: { id: string | null; row: Row | null; onChanged: () => void; onSaved: () => void }) {
  const isEdit = id !== null;
  const schema = useMemo(() => buildSchema(fields, isEdit), [isEdit]);
  const initial = useMemo(() => toFormValues(fields, row), [row]);
  const { register, control, handleSubmit, getValues, setError, clearErrors, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: isEdit ? initial : { ...initial, source: STARTER },
  });
  const [checking, setChecking] = useState(false);

  const onSubmit = handleSubmit(async (values) => {
    const result = await adminAction(isEdit ? "PATCH" : "POST", isEdit ? `content/articles/${id}/` : "content/articles/", toPayload(fields, values, isEdit));
    if (!result.ok) {
      applyServerErrors(setError, result.errors, fields);
      return;
    }
    onSaved();
  });

  const validate = async () => {
    setChecking(true);
    const fileList = getValues("source_file");
    const file = typeof FileList !== "undefined" && fileList instanceof FileList ? fileList[0] : undefined;
    const source = file ? await file.text() : String(getValues("source") ?? "");
    clearErrors("source");
    const result = await adminAction("POST", "content/articles/preview/", { source });
    if (!result.ok) applyServerErrors(setError, result.errors, fields);
    setChecking(false);
  };

  const togglePublish = async () => {
    const published = str(row ?? {}, "status") === "published";
    const result = await adminAction("POST", `content/articles/${id}/${published ? "unpublish" : "publish"}/`);
    if (result.ok) onChanged();
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={isEdit ? "ویرایش مقاله" : "مقاله‌ی جدید"}
        description={row ? `زمان مطالعه: ${formatNumber(num(row, "reading_minutes"))} دقیقه` : undefined}
        actions={
          <>
            <ListLink href="/admin/articles" className="text-sm text-primary-ink">بازگشت</ListLink>
            {isEdit && <Button variant="soft" onClick={togglePublish}>{str(row ?? {}, "status") === "published" ? "لغو انتشار" : "انتشار مقاله"}</Button>}
            {isEdit && str(row ?? {}, "status") === "published" && <Link href={`/articles/${str(row ?? {}, "slug")}`} target="_blank" className="text-sm text-primary-ink">مشاهده در سایت</Link>}
          </>
        }
      />
      <Card>
        <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <FieldRenderer key={field.name} field={field} register={register} control={control} errors={formState.errors} currentImage={field.kind === "image" ? str(row ?? {}, field.name) || null : undefined} />
          ))}
          <FieldError message={formState.errors.root?.server?.message} className="sm:col-span-2" />
          <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="soft" onClick={validate} disabled={checking}>اعتبارسنجی ساختار</Button>
            <Button type="submit" disabled={formState.isSubmitting}>{isEdit ? "ذخیره‌ی تغییرات" : "ایجاد مقاله"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
