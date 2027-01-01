"use client";

import { Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { PasteZone } from "@/components/ui/paste-zone";
import { SquareImage } from "@/components/ui/square-image";
import { notify } from "@/lib/api/client";
import { formatNumber, formatToman } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { ProductFilters } from "@/features/admin/components/product-filters";
import { ProductForm } from "@/features/admin/components/product-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { Card } from "@/features/admin/components/ui/card";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { InlinePriceCell } from "@/features/admin/components/ui/inline-price-cell";
import { StockCell, type StockChange, type StockUnit } from "@/features/admin/components/ui/stock-cell";
import { ChoiceCell } from "@/features/admin/components/ui/choice-cell";
import { ToggleCell } from "@/features/admin/components/ui/toggle-cell";
import { DeleteProductButton, DuplicateProductButton, RestoreProductButton } from "@/features/admin/components/product-actions";
import { ViewOnSiteLink } from "@/features/admin/components/view-on-site";
import { adminAction, adminGet, type Row } from "@/features/admin/lib/api";
import { brandSource, categoryTreeSource, type FieldDef, type OptionsSource } from "@/features/admin/lib/fields";
import { useCan } from "@/features/admin/lib/access-context";
import { PERMISSIONS } from "@/features/admin/lib/permissions";
import { listHref, useListFilters, useListParam } from "@/features/admin/lib/list-url";
import { bool, num, rows as rowsOf, str } from "@/features/admin/lib/row";
import { profitHint, type PriceField } from "@/features/admin/lib/product-price-hint";
import { SHIPPING_MODES, shippingChoice, shippingChoices, shippingFields, shortShippingLabel } from "@/features/admin/lib/shipping-choice";
import { useOptions, type Option } from "@/features/admin/lib/use-options";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { useServerErrors } from "@/features/admin/lib/use-server-errors";

const freightSource: OptionsSource = { path: "catalog/products/freight-methods/", labelKey: "title" };

const productFields: FieldDef[] = [
  { name: "title", label: "عنوان محصول", kind: "text", required: true, span: 2 },
  { name: "slug", label: "نامک (slug)", kind: "text", required: true, ltr: true },
  { name: "sku", label: "کد کالا (SKU)", kind: "text", required: true, ltr: true },
  { name: "owner", label: "مالک", kind: "select", required: true, optionsFrom: { path: "catalog/owners/", labelKey: "name" } },
  { name: "brand", label: "برند", kind: "select", hint: "اختیاری؛ برای کالای بدون برند خالی بگذارید.", optionsFrom: brandSource },
  { name: "category", label: "دسته‌بندی", kind: "select", required: true, optionsFrom: categoryTreeSource },
  { name: "price", label: "قیمت فروش (تومان)", kind: "price", required: true },
  { name: "discount_percent", label: "درصد تخفیف", kind: "number", hint: "۰ تا ۱۰۰" },
  { name: "discount_starts_at", label: "شروع تخفیف", kind: "datetime" },
  { name: "discount_ends_at", label: "پایان تخفیف", kind: "datetime" },
  { name: "cost_price", label: "قیمت خرید (تومان) — محرمانه", kind: "price", required: true },
  { name: "insurance_cost", label: "هزینه‌ی بیمه (تومان)", kind: "price" },
  { name: "tracks_serials", label: "ردیابی سریال / IMEI هر دستگاه", kind: "checkbox", hint: "ورود و فروش حضوری با سریال انجام می‌شود." },
  { name: "warranty_months", label: "گارانتی فروشگاه (ماه)", kind: "number", hint: "از تاریخ فروش حساب می‌شود. اگر گارانتی ندارد ۰ بگذارید." },
  { name: "warranty_info", label: "اطلاعات گارانتی", kind: "text", hint: "مثلاً «گارانتی ۲۴ ماهه شرکتی». اگر گارانتی ندارد خالی بگذارید؛ چیزی به مشتری نمایش داده نمی‌شود." },
  { name: "is_returnable", label: "قابل مرجوع باشد", kind: "checkbox", hint: "فقط برای شکستگی یا خرابی هنگام باز کردن بسته." },
  { name: "shipping_mode", label: "روش ارسال محصول", kind: "select", required: true, options: SHIPPING_MODES },
  { name: "special_shipping_provider", label: "روش باربری (برای روش‌های شامل باربری)", kind: "select", optionsFrom: freightSource },
  { name: "weight_grams", label: "وزن (گرم)", kind: "number", hint: "برای محاسبه‌ی هزینه‌ی ارسال" },
  { name: "length_cm", label: "طول بسته‌بندی (سانتی‌متر)", kind: "number", required: true, hint: "ابعاد کالا داخل کارتن؛ برای محاسبه‌ی هزینه‌ی ارسال" },
  { name: "width_cm", label: "عرض بسته‌بندی (سانتی‌متر)", kind: "number", required: true },
  { name: "height_cm", label: "ارتفاع بسته‌بندی (سانتی‌متر)", kind: "number", required: true },
  { name: "stock", label: "موجودی", kind: "number", required: true },
  { name: "is_active", label: "فعال (قابل نمایش)", kind: "checkbox" },
  { name: "is_featured", label: "محصول ویژه", kind: "checkbox" },
  { name: "short_description", label: "توضیح کوتاه", kind: "text", span: 2 },
  { name: "description", label: "توضیحات کامل", kind: "richtext", span: 2 },
  { name: "meta_title", label: "عنوان سئو", kind: "text", span: 2 },
  { name: "meta_description", label: "توضیحات سئو", kind: "textarea", span: 2 },
];

const PRICE_LABELS: Record<PriceField, string> = { price: "قیمت فروش", cost_price: "قیمت خرید" };

/** Editable price of a product row; saves just that field and refreshes the row's derived amounts. */
function PriceCell({ row, field, onSaved }: { row: Row; field: PriceField; onSaved: () => void }) {
  const save = async (amount: number): Promise<boolean> => {
    const result = await adminAction("PATCH", `catalog/products/${str(row, "id")}/`, { [field]: amount });
    if (result.ok) onSaved();
    return result.ok;
  };
  const showsCost = useCan()(PERMISSIONS.costView);
  const discounted = field === "price" && num(row, "final_price") < num(row, "price");
  const profit = num(row, "unit_profit");
  const secondary = field === "cost_price"
    ? <>سود واحد: <span className={profit < 0 ? "text-danger" : "text-success"}>{formatToman(profit)}</span></>
    : discounted && <>نهایی: {formatToman(num(row, "final_price"))} ({formatNumber(num(row, "discount_percent"))}٪ تخفیف)</>;
  return (
    <InlinePriceCell
      value={num(row, field)}
      label={`${PRICE_LABELS[field]} ${str(row, "title")}`}
      onSave={save}
      hint={showsCost ? (draft) => profitHint(row, field, draft) : undefined}
      secondary={secondary}
    />
  );
}

/** Quick stock edit of a product row, per variety and color; recorded as inventory adjustments so the ledger stays complete. */
function ProductStockCell({ row, onSaved }: { row: Row; onSaved: () => void }) {
  const variants = rowsOf(row, "variants");
  const units: StockUnit[] = variants.length > 0
    ? variants.map((variant) => ({ id: num(variant, "id"), label: str(variant, "variant_label"), colorHex: str(variant, "color_hex"), stock: num(variant, "stock") }))
    : [{ id: null, label: str(row, "title"), stock: num(row, "stock") }];
  const save = async (changes: StockChange[]): Promise<boolean> => {
    const result = await adminAction("POST", "inventory/stock/adjust-units/", {
      product: num(row, "id"), changes: changes.map(({ id, delta }) => ({ variant: id, delta })), note: "ویرایش سریع موجودی از فهرست محصولات",
    });
    if (result.ok) onSaved();
    return result.ok;
  };
  return <StockCell title={str(row, "title")} units={units} onSave={save} />;
}

function ActiveCell({ row, onSaved }: { row: Row; onSaved: () => void }) {
  const save = async (next: boolean): Promise<boolean> => {
    const result = await adminAction("PATCH", `catalog/products/${str(row, "id")}/`, { is_active: next });
    if (result.ok) onSaved();
    return result.ok;
  };
  return <ToggleCell value={bool(row, "is_active")} label={`نمایش ${str(row, "title")} در سایت`} onText="فعال" offText="غیرفعال" onSave={save} />;
}

/** Shipping method of a product row; one pick saves the mode and its freight method together. */
function ShippingCell({ row, choices, onSaved }: { row: Row; choices: Option[]; onSaved: () => void }) {
  const mode = str(row, "shipping_mode");
  const save = async (choice: string): Promise<boolean> => {
    const result = await adminAction("PATCH", `catalog/products/${str(row, "id")}/`, shippingFields(choice));
    if (result.ok) onSaved();
    return result.ok;
  };
  return (
    <ChoiceCell
      value={shippingChoice(mode, str(row, "special_shipping_provider"))}
      options={choices}
      label={`روش ارسال ${str(row, "title")}`}
      selectedLabel={shortShippingLabel(mode)}
      onSave={save}
    />
  );
}

/** Read-only columns of the deleted products, which can only be restored. */
const DELETED_COLUMNS: Column[] = [
  { key: "title", label: "محصول", width: "45%", render: (r) => <ProductCell row={r} /> },
  { key: "price", label: "قیمت فروش", render: (r) => formatToman(num(r, "price")) },
  { key: "stock", label: "موجودی", render: (r) => formatNumber(num(r, "stock")) },
  { key: "is_active", label: "وضعیت", render: (r) => (bool(r, "is_active") ? "فعال" : "غیرفعال") },
];

/** Room for the view, copy and delete buttons of a row. */
const ACTIONS_WIDTH = 156;

export function ProductsScreen() {
  const showsCost = useCan()(PERMISSIONS.costView);
  const router = useRouter();
  const [search] = useListParam("search");
  const [filters, setFilters] = useListFilters();
  const [category, setCategory] = useListParam("category");
  const [active, setActive] = useListParam("active");
  const [low, setLow] = useListParam("low");
  const [deletedParam, setDeletedParam] = useListParam("deleted");
  const showsDeleted = deletedParam === "true";
  const params = { deleted: showsDeleted ? "true" : undefined, ...filters, category: category || undefined, is_active: active || undefined, stock__lte: low ? "5" : undefined };

  const shipping = shippingChoices(useOptions(freightSource));

  const columns = (reload: () => void): Column[] => [
    { key: "title", label: "محصول", width: "26%", render: (r) => <ProductCell row={r} /> },
    { key: "price", label: "قیمت فروش", render: (r) => <PriceCell row={r} field="price" onSaved={reload} /> },
    ...(showsCost
      ? [
          { key: "cost_price", label: "قیمت خرید", render: (r: Row) => <PriceCell row={r} field="cost_price" onSaved={reload} /> },
        ]
      : []),
    { key: "stock", label: "موجودی", render: (r) => <ProductStockCell row={r} onSaved={reload} /> },
    { key: "shipping_mode", label: "روش ارسال", width: "18%", render: (r) => <ShippingCell row={r} choices={shipping} onSaved={reload} /> },
    { key: "is_active", label: "وضعیت", render: (r) => <ActiveCell row={r} onSaved={reload} /> },
  ];

  return (
    <div>
      <PageHeader title="محصولات" actions={<Link href="/admin/products/new" className="transition-smooth flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-strong"><Plus className="size-4" />محصول جدید</Link>} />
      <ResourceList
        endpoint="catalog/products/"
        columns={showsDeleted ? DELETED_COLUMNS : columns}
        params={params}
        searchable
        onRowClick={showsDeleted ? undefined : (row) => router.push(`/admin/products/${str(row, "id")}`)}
        isMuted={(row) => !bool(row, "is_active")}
        actionsWidth={ACTIONS_WIDTH}
        actions={(row, reload) => showsDeleted ? <RestoreProductButton row={row} onRestored={reload} /> : (
          <>
            <ViewOnSiteLink row={row} />
            <DuplicateProductButton row={row} compact />
            <DeleteProductButton row={row} compact onDeleted={reload} />
          </>
        )}
        filters={
          <>
            <FilterSelect label="دسته" value={category} source={categoryTreeSource} onChange={setCategory} />
            <FilterSelect label="وضعیت" value={active} options={[{ value: "true", label: "فعال" }, { value: "false", label: "غیرفعال" }]} onChange={setActive} />
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={low === "true"} onChange={(e) => setLow(e.target.checked ? "true" : "")} className="size-4 accent-primary" />کم‌موجود</label>
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={showsDeleted} onChange={(e) => setDeletedParam(e.target.checked ? "true" : "")} className="size-4 accent-primary" />حذف‌شده‌ها</label>
            {!showsDeleted && <ProductFilters endpoint="catalog/products/" context={{ search, category, is_active: active }} values={filters} onChange={setFilters} />}
          </>
        }
      />
    </div>
  );
}

/** Cover thumbnail (the first gallery image) beside the title and SKU. */
function ProductCell({ row }: { row: Row }) {
  const cover = mediaUrl(str(rowsOf(row, "images")[0] ?? {}, "image"));
  return (
    <span className="flex items-center gap-3">
      <SquareImage src={cover} className="size-14" />
      <span className="min-w-0">
        <span className="block font-medium">{str(row, "title")}</span>
        <span className="block font-mono text-xs text-fg-muted">{str(row, "sku")}</span>
      </span>
    </span>
  );
}

const IMAGE_FIELDS = ["image"];

type ImageKind = "journal" | "store";

/** Upload/delete grid for one image kind; the first journal image is the product cover. */
function ImageGroup({ productId, row, kind, onChanged }: { productId: string; row: Row; kind: ImageKind; onChanged: () => void }) {
  const images = rowsOf(row, "images").filter((image) => str(image, "kind") === kind);
  const serverErrors = useServerErrors(IMAGE_FIELDS);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    serverErrors.reset();
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.set("image", file);
      form.set("kind", kind);
      const result = await adminAction("POST", `catalog/products/${productId}/images/`, form);
      if (!result.ok) {
        serverErrors.capture(result);
        break;
      }
    }
    onChanged();
  };
  const makeCover = async (imageId: number) => {
    const result = await adminAction("POST", `catalog/products/${productId}/images/${imageId}/cover/`);
    if (result.ok) onChanged();
  };
  return (
    <PasteZone>
    <div className="flex flex-wrap gap-3">
      {images.map((image, index) => (
        <div key={num(image, "id")} className="relative size-28 overflow-hidden rounded-xl">
          <SquareImage src={mediaUrl(str(image, "image"))} className="size-28" />
          {kind === "journal" && index === 0 && <span className="absolute inset-x-0 bottom-0 bg-primary py-0.5 text-center text-[0.65rem] text-primary-fg">تصویر اصلی</span>}
          {kind === "journal" && index > 0 && (
            <button type="button" onClick={() => void makeCover(num(image, "id"))} className="transition-smooth absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-scrim py-1 text-[0.65rem] text-surface hover:bg-primary hover:text-primary-fg">
              <Star className="size-3" />تصویر اصلی شود
            </button>
          )}
          <button type="button" aria-label="حذف تصویر" onClick={async () => { const r = await adminAction("DELETE", `catalog/products/${productId}/images/${num(image, "id")}/`); if (r.ok) onChanged(); }} className="absolute end-1 top-1 rounded-full bg-scrim p-1 text-surface"><Trash2 className="size-3.5" /></button>
        </div>
      ))}
      <label className="transition-smooth flex size-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-xs text-fg-muted hover:border-primary hover:text-primary-ink">
        <Plus className="size-5" />افزودن تصویر
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
      </label>
    </div>
    <FieldError message={serverErrors.of("image") ?? serverErrors.general} />
    </PasteZone>
  );
}

const IMAGE_GROUPS: readonly { kind: ImageKind; title: string; hint: string }[] = [
  { kind: "journal", title: "تصاویر ژورنالی", hint: "عکس‌های رسمی محصول. اولین عکس، تصویر اصلی است." },
  { kind: "store", title: "تصاویر فروشگاه", hint: "عکس‌های واقعی از فروشگاه؛ بدون تصویر، زبانه‌ی «فروشگاه» نمایش داده نمی‌شود." },
];

function ImagesManager({ productId, row, onChanged }: { productId: string; row: Row; onChanged: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      {IMAGE_GROUPS.map((group) => (
        <div key={group.kind} className="flex flex-col gap-2">
          <h4 className="text-sm font-bold">{group.title}</h4>
          <p className="text-xs text-fg-muted">{group.hint}</p>
          <ImageGroup productId={productId} row={row} kind={group.kind} onChanged={onChanged} />
        </div>
      ))}
    </div>
  );
}

/** Create/edit page for a product (id === null creates a new one). */
export function ProductEditor({ id }: { id: string | null }) {
  const router = useRouter();
  const [row, setRow] = useState<Row | null>(null);

  const load = useCallback(async (): Promise<Row | null> => {
    const result = await adminGet(`catalog/products/${id}/`);
    if (!result.ok) notify(result);
    return result.ok ? result.data : null;
  }, [id]);
  useEffect(() => {
    if (!id) return;
    let active = true;
    void load().then((loaded) => active && loaded && setRow(loaded));
    return () => {
      active = false;
    };
  }, [id, load]);

  /** Only the gallery is refreshed after an upload; everything typed in the form stays. */
  const refreshImages = async () => {
    const fresh = await load();
    if (fresh) setRow((current) => ({ ...current, images: fresh.images }));
  };
  const saved = (product: Row) => {
    if (id) setRow(product);
    else router.replace(`/admin/products/${str(product, "id")}`);
  };

  if (id && !row) return <p className="text-sm text-fg-muted">در حال بارگذاری...</p>;
  const hasVariants = row !== null && rowsOf(row, "variants").length > 0;
  return (
    <ProductForm
      key={id}
      fields={hasVariants ? productFields.map((field) => (field.name === "stock" ? { ...field, readOnly: true } : field)) : productFields}
      row={row}
      onSaved={saved}
      onDeleted={() => router.replace(listHref("/admin/products"))}
      images={id && row ? <Card title="تصاویر"><ImagesManager productId={id} row={row} onChanged={() => void refreshImages()} /></Card> : null}
    />
  );
}
