"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, ExternalLink, Save } from "lucide-react";
import { useMemo, type KeyboardEvent, type ReactNode } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatNumber, formatToman } from "@/lib/format";
import { FieldRenderer } from "@/features/admin/components/forms/field-renderer";
import { DeleteProductButton, DuplicateProductButton } from "@/features/admin/components/product-actions";
import { SpecsEditor } from "@/features/admin/components/specs-editor";
import { Card } from "@/features/admin/components/ui/card";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { ListLink } from "@/features/admin/components/ui/list-link";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { UnitStockFields } from "@/features/admin/components/variants/unit-stock-fields";
import { VariantsEditor } from "@/features/admin/components/variants/variants-editor";
import { productSiteHref } from "@/features/admin/components/view-on-site";
import { useCan } from "@/features/admin/lib/access-context";
import { PERMISSIONS } from "@/features/admin/lib/permissions";
import { adminSubmit, type Row } from "@/features/admin/lib/api";
import { applyServerErrors } from "@/features/admin/lib/apply-server-errors";
import { buildSchema, toFormValues, toPayload, type FieldDef, type FormValues } from "@/features/admin/lib/fields";
import { bool, num, str } from "@/features/admin/lib/row";
import { useAttributesDraft } from "@/features/admin/lib/use-attributes-draft";
import { useUnsavedWarning } from "@/features/admin/lib/use-unsaved-warning";
import { useVariantsDraft } from "@/features/admin/lib/use-variants-draft";

interface ProductFormProps {
  fields: FieldDef[];
  row: Row | null;
  onSaved: (row: Row) => void;
  /** Gallery editor; its uploads are stored at once and never touch what is typed here. */
  images?: ReactNode;
  onDeleted?: () => void;
}

const ENDPOINT = "catalog/products/";
const GRID = "grid gap-x-3 gap-y-3";

/** Errors of the form's own fields; varieties and specs show theirs beside their rows. */
function withoutSections(errors: unknown): unknown {
  if (typeof errors !== "object" || errors === null || Array.isArray(errors)) return errors;
  return Object.fromEntries(Object.entries(errors).filter(([key]) => key !== "variants" && key !== "attributes"));
}

/** Live unit profit and margin from the numbers being typed, so the effect of a price change is visible before saving. */
function MarginChip({ control }: { control: Control<FormValues> }) {
  const [price, discount, cost] = useWatch({ control, name: ["price", "discount_percent", "cost_price"] });
  const sale = Number(price) || 0;
  const percent = Math.min(100, Math.max(0, Number(discount) || 0));
  const final = Math.round(sale * (1 - percent / 100));
  const profit = final - (Number(cost) || 0);
  const margin = final > 0 ? Math.round((profit / final) * 1000) / 10 : 0;
  return (
    <div role="status" className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-3 py-2 text-sm", profit < 0 ? "bg-danger/10 text-danger" : "bg-success/15")}>
      <span>قیمت نهایی: <b>{formatToman(final)}</b></span>
      <span>سود هر واحد: <b>{formatToman(profit)}</b></span>
      <span>حاشیه سود: <b>{formatNumber(margin)}٪</b></span>
    </div>
  );
}

const NEW_PRODUCT: Row = {};

/**
 * Product create/edit form: the fields that matter most come first, secondary ones follow, the save bar never scrolls away.
 * One button saves every section together (fields, varieties and stock, specs) and only what was changed is sent, so
 * saving never drops something typed elsewhere on the page nor overwrites stock sold in the meantime.
 */
export function ProductForm({ fields: allFields, row, onSaved, images, onDeleted }: ProductFormProps) {
  const showsCost = useCan()(PERMISSIONS.costView);
  const fields = useMemo(() => (showsCost ? allFields : allFields.filter((field) => field.name !== "cost_price")), [allFields, showsCost]);
  const isEdit = row !== null;
  const variants = useVariantsDraft(row ?? NEW_PRODUCT);
  // A new product that is divided has no stock of its own: each variety and color brings its stock.
  const ownsStock = isEdit || variants.mode === null;
  const active = useMemo(() => (ownsStock ? fields : fields.filter((field) => field.name !== "stock")), [fields, ownsStock]);
  const schema = useMemo(() => buildSchema(active, isEdit), [active, isEdit]);
  const { register, control, handleSubmit, setError, reset, formState } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(fields, row) });
  const byName = useMemo(() => new Map(fields.map((field) => [field.name, field])), [fields]);

  const attributes = useAttributesDraft(row ?? NEW_PRODUCT);
  const { dirtyFields, isSubmitting } = formState;
  const dirty = Object.keys(dirtyFields).length > 0 || variants.dirty || attributes.dirty;
  useUnsavedWarning(dirty && !isSubmitting);

  /** Store the changes; resolves to the saved product, or null when something has to be corrected first. */
  const save = async (values: FormValues): Promise<Row | null> => {
    if (variants.problem) return null;
    const changed = isEdit ? fields.filter((field) => dirtyFields[field.name] && !field.readOnly) : active;
    const payload = { ...toPayload(changed, values, isEdit), ...variants.payload(), ...attributes.payload() };
    const result = await adminSubmit(isEdit ? "PATCH" : "POST", isEdit ? `${ENDPOINT}${String(row.id)}/` : ENDPOINT, payload);
    if (!result.ok) {
      variants.showErrors(result.errors);
      attributes.showErrors(result.errors);
      applyServerErrors(setError, withoutSections(result.errors), fields);
      return null;
    }
    reset(toFormValues(fields, result.data));
    variants.reset(result.data);
    attributes.reset(result.data);
    onSaved(result.data);
    return result.data;
  };
  const onSubmit = handleSubmit(async (values) => {
    await save(values);
  });

  /** Show the public page; unsaved changes are stored first, so what opens is the final result. */
  const view = async () => {
    if (!row) return;
    if (!dirty) return void window.open(productSiteHref(row), "_blank", "noopener");
    const tab = window.open("", "_blank"); // opened inside the click: browsers block windows opened after a request
    let saved: Row | null = null;
    await handleSubmit(async (values) => {
      saved = await save(values);
    })();
    if (saved && bool(saved, "is_active")) tab?.location.replace(productSiteHref(saved));
    else tab?.close();
  };

  /** Enter inside a field must not save the whole product by accident; the save button and Ctrl/Cmd+Enter do. */
  const guardEnter = (event: KeyboardEvent<HTMLFormElement>) => {
    const target = event.target;
    if (event.key !== "Enter" || !(target instanceof HTMLInputElement)) return;
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
  };

  const group = (names: string[], className = "sm:grid-cols-2") => (
    <div className={cn(GRID, className)}>
      {names.map((name) => {
        const field = byName.get(name);
        return field ? <FieldRenderer key={name} compact field={field} register={register} control={control} errors={formState.errors} /> : null;
      })}
    </div>
  );
  const title = row ? str(row, "title") : "محصول جدید";
  const [category, price, cost] = useWatch({ control, name: ["category", "price", "cost_price"] });
  const willBeActive = useWatch({ control, name: "is_active" }) === true;
  const serverError = formState.errors.root?.server?.message;

  return (
    <form onSubmit={onSubmit} onKeyDown={guardEnter} noValidate className="flex flex-col gap-4">
      <div className="sticky top-14 z-20 -mx-4 flex items-center gap-3 border-b border-border bg-glass px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <ListLink href="/admin/products" aria-label="بازگشت به فهرست محصولات" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-sunken"><ArrowRight className="size-5" aria-hidden /></ListLink>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-black sm:text-lg">{title}</h1>
          {row && <p className="truncate text-xs text-fg-muted" dir="ltr">{str(row, "sku")}</p>}
        </div>
        {row && <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge>}
        {row && <DuplicateProductButton row={row} disabled={dirty || isSubmitting} />}
        {row && onDeleted && <DeleteProductButton row={row} onDeleted={onDeleted} />}
        {dirty && isEdit && !variants.problem && <span className="hidden text-xs font-medium text-fg-muted sm:block">تغییرات ذخیره‌نشده</span>}
        {row && (
          <Button variant="soft" disabled={isSubmitting || !willBeActive} title={willBeActive ? undefined : "محصول غیرفعال در سایت نمایش داده نمی‌شود."} onClick={() => void view()} className="h-11 px-3 sm:px-4">
            <ExternalLink className="size-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">{dirty ? "ذخیره و مشاهده در سایت" : "مشاهده در سایت"}</span>
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting || variants.problem !== null || (isEdit && !dirty)} className="h-11 px-5"><Save className="size-4" aria-hidden />ذخیره</Button>
      </div>
      {variants.problem && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">ذخیره ممکن نیست: {variants.problem} (بخش «تنوع، رنگ و موجودی»)</p>}
      <FieldError message={serverError} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 gap-4">
          <Card title="اطلاعات اصلی">
            <div className="grid gap-3">
              {group(["title"], "grid-cols-1")}
              {group(["brand", "category", "owner"], "sm:grid-cols-2 xl:grid-cols-3")}
              {group(["sku", "slug"])}
            </div>
          </Card>

          <Card title="قیمت و موجودی">
            <div className="grid gap-3">
              {group(["price", "discount_percent", "cost_price"], showsCost ? "sm:grid-cols-3" : "sm:grid-cols-2")}
              {showsCost && <MarginChip control={control} />}
              {row && variants.mode !== null && <UnitStockFields row={row} draft={variants} />}
              {group([...(variants.mode === null ? ["stock"] : []), "insurance_cost", "tracks_serials"], "sm:grid-cols-3")}
              {group(["discount_starts_at", "discount_ends_at"])}
            </div>
          </Card>

          {images}
          <Card title="تنوع، رنگ و موجودی"><VariantsEditor row={row ?? { price, cost_price: cost }} draft={variants} /></Card>
          <Card title="ویژگی‌ها و جدول مشخصات (برای مشتری و فیلترها)"><SpecsEditor draft={attributes} category={Number(category) || 0} /></Card>

          <Card title="ارسال و بسته‌بندی">
            <div className="grid gap-3">
              {group(["shipping_mode", "special_shipping_provider"])}
              {group(["weight_grams", "length_cm", "width_cm", "height_cm"], "grid-cols-2 sm:grid-cols-4")}
            </div>
          </Card>

          <Card title="توضیحات محصول">
            <div className="grid gap-3">
              {group(["short_description"], "grid-cols-1")}
              {group(["description"], "grid-cols-1")}
            </div>
          </Card>

          <Card title="گارانتی و مرجوعی">
            <div className="grid gap-3">
              {group(["warranty_months", "warranty_info"])}
              {group(["is_returnable"], "grid-cols-1")}
            </div>
          </Card>

          <details className="rounded-card border border-border bg-surface-raised p-4 [&[open]>summary]:mb-3">
            <summary className="cursor-pointer text-sm font-bold">تنظیمات سئو</summary>
            {group(["meta_title", "meta_description"], "grid-cols-1")}
          </details>
        </div>

        <aside className="grid content-start gap-4 lg:sticky lg:top-32">
          <Card title="وضعیت انتشار">
            <div className="grid gap-3">{group(["is_active", "is_featured"], "grid-cols-1")}</div>
          </Card>
          {row && (
            <Card title="خلاصه">
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                {[
                  ["قیمت نهایی", formatToman(num(row, "final_price"))],
                  ...(showsCost ? [["قیمت خرید", formatToman(num(row, "cost_price"))], ["سود هر واحد", formatToman(num(row, "unit_profit"))]] : []),
                  ["موجودی", formatNumber(num(row, "stock"))],
                  ["تعداد فروش", formatNumber(num(row, "sold_count"))],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0"><dt className="text-xs text-fg-muted">{label}</dt><dd className="font-black [overflow-wrap:anywhere]">{value}</dd></div>
                ))}
              </dl>
            </Card>
          )}
        </aside>
      </div>
    </form>
  );
}
