"use client";

import { ImageOff, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ColorDot } from "@/components/ui/color-dot";
import { NumericInput } from "@/components/ui/numeric-input";
import { notify } from "@/lib/api/client";
import { PriceInput } from "@/components/ui/price-input";
import { formatNumber, formatToman } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import { Card } from "@/features/admin/components/ui/card";
import type { Column } from "@/features/admin/components/ui/data-table";
import { Select } from "@/components/ui/select";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { InlinePriceCell } from "@/features/admin/components/ui/inline-price-cell";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, adminList, withQuery, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, rows as rowsOf, str } from "@/features/admin/lib/row";
import { profitHint, type PriceField } from "@/features/admin/lib/product-price-hint";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { useServerErrors } from "@/features/admin/lib/use-server-errors";
import { listErrors, type ListErrors } from "@/features/admin/lib/server-errors";
import { useOptions } from "@/features/admin/lib/use-options";

const shippingModes = [{ value: "default", label: "پیش‌فرض (پست و تیپاکس)" }, { value: "special", label: "خاص (باربری، با هماهنگی)" }];

const productFields: FieldDef[] = [
  { name: "title", label: "عنوان محصول", kind: "text", required: true, span: 2 },
  { name: "slug", label: "نامک (slug)", kind: "text", required: true, ltr: true },
  { name: "sku", label: "کد کالا (SKU)", kind: "text", required: true, ltr: true },
  { name: "owner", label: "مالک", kind: "select", required: true, optionsFrom: { path: "catalog/owners/", labelKey: "name" } },
  { name: "brand", label: "برند", kind: "select", required: true, optionsFrom: { path: "catalog/brands/", labelKey: "name" } },
  { name: "category", label: "دسته‌بندی", kind: "select", required: true, optionsFrom: { path: "catalog/categories/tree/", labelKey: "name", tree: true } },
  { name: "price", label: "قیمت فروش (تومان)", kind: "price", required: true },
  { name: "discount_percent", label: "درصد تخفیف", kind: "number", hint: "۰ تا ۱۰۰" },
  { name: "discount_starts_at", label: "شروع تخفیف", kind: "datetime" },
  { name: "discount_ends_at", label: "پایان تخفیف", kind: "datetime" },
  { name: "cost_price", label: "قیمت فاکتور خرید (تومان) — محرمانه", kind: "price", required: true, hint: "برای گزارش سود؛ هرگز به کاربران نمایش داده نمی‌شود." },
  { name: "insurance_cost", label: "هزینه‌ی بیمه (تومان)", kind: "price" },
  { name: "tracks_serials", label: "ردیابی سریال/IMEI هر دستگاه", kind: "checkbox", hint: "برای گوشی و کالاهایی که هر دستگاه سریال، قیمت خرید و گارانتی جدا دارد. با روشن بودن، ورود و فروش حضوری با سریال انجام می‌شود." },
  { name: "warranty_months", label: "گارانتی فروشگاه (ماه)", kind: "number", hint: "۰ یعنی بدون گارانتی؛ از تاریخ فروش حساب می‌شود." },
  { name: "warranty_info", label: "اطلاعات گارانتی", kind: "text", span: 2, hint: "مثلاً «گارانتی ۲۴ ماهه شرکتی» یا «بدون گارانتی»؛ در صفحه‌ی محصول نمایش داده می‌شود." },
  { name: "is_returnable", label: "قابل مرجوع باشد", kind: "checkbox", hint: "فقط در صورت شکستگی یا خرابی هنگام باز کردن بسته؛ شرایط در صفحه‌ی محصول و بعد از پرداخت به مشتری اعلام می‌شود." },
  { name: "shipping_mode", label: "روش ارسال محصول", kind: "select", required: true, options: shippingModes, hint: "«پیش‌فرض»: پست پیشتاز، تیپاکس و تیپاکس پس‌کرایه. «خاص»: برای کالاهای حجیم مثل یخچال و لباسشویی که هزینه‌ی حمل باید با باربری هماهنگ شود." },
  { name: "special_shipping_provider", label: "روش باربری (فقط برای روش خاص)", kind: "select", optionsFrom: { path: "shipping/providers/", labelKey: "title", query: { kind: "freight" } } },
  { name: "weight_grams", label: "وزن (گرم)", kind: "number", hint: "برای محاسبه‌ی هزینه‌ی ارسال" },
  { name: "length_cm", label: "طول بسته‌بندی (سانتی‌متر)", kind: "number", required: true, hint: "ابعاد کالا داخل کارتن؛ برای محاسبه‌ی هزینه‌ی ارسال" },
  { name: "width_cm", label: "عرض بسته‌بندی (سانتی‌متر)", kind: "number", required: true },
  { name: "height_cm", label: "ارتفاع بسته‌بندی (سانتی‌متر)", kind: "number", required: true },
  { name: "stock", label: "موجودی", kind: "number", required: true },
  { name: "is_active", label: "فعال (قابل نمایش)", kind: "checkbox" },
  { name: "is_featured", label: "محصول ویژه", kind: "checkbox" },
  { name: "short_description", label: "توضیح کوتاه", kind: "text", span: 2 },
  { name: "description", label: "توضیحات کامل", kind: "textarea", span: 2 },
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
  const discounted = field === "price" && num(row, "final_price") < num(row, "price");
  return (
    <InlinePriceCell
      value={num(row, field)}
      label={`${PRICE_LABELS[field]} ${str(row, "title")}`}
      onSave={save}
      hint={(draft) => profitHint(row, field, draft)}
      secondary={discounted && <>نهایی: {formatToman(num(row, "final_price"))} ({formatNumber(num(row, "discount_percent"))}٪ تخفیف)</>}
    />
  );
}

export function ProductsScreen({ initialLow }: { initialLow: boolean }) {
  const router = useRouter();
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [active, setActive] = useState("");
  const [low, setLow] = useState(initialLow);
  const brands = useOptions({ path: "catalog/brands/", labelKey: "name" });
  const categories = useOptions({ path: "catalog/categories/tree/", labelKey: "name", tree: true });
  const params = { brand: brand || undefined, category: category || undefined, is_active: active || undefined, stock__lte: low ? "5" : undefined };

  const columns = (reload: () => void): Column[] => [
    { key: "title", label: "محصول", render: (r) => <ProductCell row={r} /> },
    { key: "price", label: "قیمت فروش", render: (r) => <PriceCell row={r} field="price" onSaved={reload} /> },
    { key: "cost_price", label: "قیمت خرید", render: (r) => <PriceCell row={r} field="cost_price" onSaved={reload} /> },
    { key: "unit_profit", label: "سود واحد", render: (r) => <span className={num(r, "unit_profit") < 0 ? "text-danger" : "text-success"}>{formatToman(num(r, "unit_profit"))}</span> },
    { key: "stock", label: "موجودی", render: (r) => <ToneBadge tone={num(r, "stock") === 0 ? "danger" : num(r, "stock") <= 5 ? "warning" : "neutral"}>{formatNumber(num(r, "stock"))}</ToneBadge> },
    { key: "is_active", label: "وضعیت", render: (r) => <ToneBadge tone={bool(r, "is_active") ? "success" : "neutral"}>{bool(r, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
  ];
  const resetKey = [brand, category, active, low].join("|");

  return (
    <div>
      <PageHeader title="محصولات" actions={<Link href="/admin/products/new" className="transition-smooth flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-strong"><Plus className="size-4" />محصول جدید</Link>} />
      <ResourceList
        endpoint="catalog/products/"
        columns={columns}
        params={params}
        searchable
        resetKey={resetKey}
        onRowClick={(row) => router.push(`/admin/products/${str(row, "id")}`)}
        filters={
          <>
            <FilterSelect label="برند" value={brand} options={brands} onChange={setBrand} />
            <FilterSelect label="دسته" value={category} options={categories} onChange={setCategory} />
            <FilterSelect label="وضعیت" value={active} options={[{ value: "true", label: "فعال" }, { value: "false", label: "غیرفعال" }]} onChange={setActive} />
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} className="size-4 accent-primary" />کم‌موجود</label>
          </>
        }
      />
    </div>
  );
}

interface AttributeDef {
  id: number;
  name: string;
  kind: string;
  unit: string;
  options: { id: number; value: string }[];
}

function toAttributeDef(row: Row): AttributeDef {
  return { id: num(row, "id"), name: str(row, "name"), kind: str(row, "kind"), unit: str(row, "unit"), options: rowsOf(row, "options").map((o) => ({ id: num(o, "id"), value: str(o, "value") })) };
}

function AttributesEditor({ productId, row, onSaved }: { productId: string; row: Row; onSaved: () => void }) {
  const [defs, setDefs] = useState<AttributeDef[]>([]);
  const [values, setValues] = useState<Record<number, string>>(() => {
    const initial: Record<number, string> = {};
    for (const v of rowsOf(row, "attribute_values")) {
      const id = num(v, "attribute");
      initial[id] = v.option ? String(v.option) : v.value_number !== null && v.value_number !== undefined && str(v, "value_number") !== "" ? String(Number(v.value_number)) : v.value_bool === true ? "true" : v.value_bool === false ? "false" : str(v, "value_text");
    }
    return initial;
  });
  const [errors, setErrors] = useState<Record<number, string>>({});
  useEffect(() => {
    let active = true;
    void adminList(withQuery("catalog/attributes/", { page_size: "100" })).then((r) => active && r.ok && setDefs(r.data.results.map(toAttributeDef)));
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    const filled = defs.filter((def) => (values[def.id] ?? "") !== "");
    const attributes = filled.map((def): Record<string, number | string | boolean> => {
      const value = values[def.id] ?? "";
      if (def.kind === "choice") return { attribute: def.id, option: Number(value) };
      if (def.kind === "number") return { attribute: def.id, value_number: Number(value) };
      if (def.kind === "boolean") return { attribute: def.id, value_bool: value === "true" };
      return { attribute: def.id, value_text: value };
    });
    const result = await adminAction("PATCH", `catalog/products/${productId}/`, { attributes });
    if (result.ok) {
      setErrors({});
      onSaved();
      return;
    }
    const { items } = listErrors(result.errors, "attributes");
    const byDef: Record<number, string> = {};
    filled.forEach((def, index) => {
      const message = items[index];
      if (message) byDef[def.id] = message;
    });
    setErrors(byDef);
  };

  if (defs.length === 0) return <p className="text-sm text-fg-muted">ویژگی‌ای تعریف نشده است. از بخش «ویژگی‌ها» اضافه کنید.</p>;
  const input = "h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {defs.map((def) => (
        <label key={def.id} className="text-xs text-fg-muted">
          {def.name}{def.unit && ` (${def.unit})`}
          {def.kind === "choice" ? (
            <Select label={def.name} clearable value={values[def.id] ?? ""} onChange={(next) => setValues({ ...values, [def.id]: next })} options={def.options.map((o) => ({ value: String(o.id), label: o.value }))} placeholder="—" />
          ) : def.kind === "boolean" ? (
            <Select label={def.name} clearable value={values[def.id] ?? ""} onChange={(next) => setValues({ ...values, [def.id]: next })} options={[{ value: "true", label: "بله" }, { value: "false", label: "خیر" }]} placeholder="—" />
          ) : (
            def.kind === "number" ? (
              <NumericInput decimal stepper={false} className={input} value={values[def.id] ?? ""} onValueChange={(value) => setValues({ ...values, [def.id]: value })} />
            ) : (
              <input className={input} value={values[def.id] ?? ""} onChange={(e) => setValues({ ...values, [def.id]: e.target.value })} />
            )
          )}
          {errors[def.id] && <span role="alert" className="mt-1 block text-xs text-danger">{errors[def.id]}</span>}
        </label>
      ))}
      <div className="sm:col-span-2"><Button onClick={save}>ذخیره‌ی ویژگی‌ها</Button></div>
    </div>
  );
}

interface PaletteColor {
  id: number;
  name: string;
  hex: string;
}

/** A signed difference from the product's own amount, edited as direction + absolute Toman amount. */
interface DeltaDraft {
  open: boolean;
  /** -1 when this color is cheaper than the product. */
  sign: 1 | -1;
  /** Digits of the absolute difference; empty means no difference. */
  amount: string;
}

interface VariantDraft {
  color: number;
  stock: string;
  price: DeltaDraft;
  cost: DeltaDraft;
}

const noDelta: DeltaDraft = { open: false, sign: 1, amount: "" };
const deltaFrom = (value: number): DeltaDraft => ({ open: value !== 0, sign: value < 0 ? -1 : 1, amount: String(Math.abs(value)) });
const deltaValue = (delta: DeltaDraft): number => (delta.open ? delta.sign * Number(delta.amount || 0) : 0);

const variantInput = "h-10 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

interface DeltaFieldsProps {
  /** Noun of the amount, e.g. "قیمت" or "بهای خرید". */
  noun: string;
  base: number;
  delta: DeltaDraft;
  onChange: (next: DeltaDraft) => void;
}

/** Optional per-color amount: "more / less than the product by X", with the resulting amount shown. */
function DeltaFields({ noun, base, delta, onChange }: DeltaFieldsProps) {
  const result = Math.max(0, base + delta.sign * (Number(delta.amount) || 0));
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-sunken p-2 ps-9 text-sm">
      <span className="text-fg-muted">{noun} این رنگ از {noun} محصول</span>
      <Select label="جهت تفاوت" className="min-w-28" value={String(delta.sign)} onChange={(next) => onChange({ ...delta, sign: next === "-1" ? -1 : 1 })} options={[{ value: "1", label: "بیشتر" }, { value: "-1", label: "کمتر" }]} />
      <PriceInput aria-label={`مبلغ تفاوت ${noun} (تومان)`} placeholder="مبلغ (تومان)" className={`${variantInput} w-40`} value={delta.amount} onValueChange={(amount) => onChange({ ...delta, amount })} />
      <span className="text-fg-muted">{noun} رنگ: <b className="text-fg">{formatToman(result)}</b></span>
      <button type="button" onClick={() => onChange(noDelta)} className="rounded-lg px-2 py-1 text-xs text-danger hover:bg-surface-raised">{`برگشت به ${noun} محصول`}</button>
    </div>
  );
}

/** Color variants of a product: pick colors from the shared palette and set each one's stock. */
function VariantsEditor({ productId, row, onSaved }: { productId: string; row: Row; onSaved: () => void }) {
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  const [errors, setErrors] = useState<ListErrors>({ items: [] });
  const [drafts, setDrafts] = useState<VariantDraft[]>(() => rowsOf(row, "variants").map((v) => ({ color: num(v, "color"), stock: String(num(v, "stock")), price: deltaFrom(num(v, "price_delta")), cost: deltaFrom(num(v, "cost_delta")) })));
  useEffect(() => {
    let active = true;
    void adminList(withQuery("catalog/colors/", { page_size: "100", is_active: "true" })).then((r) => {
      if (active && r.ok) setPalette(r.data.results.map((c) => ({ id: num(c, "id"), name: str(c, "name"), hex: str(c, "hex_code") })));
    });
    return () => {
      active = false;
    };
  }, []);

  const used = new Set(drafts.map((d) => d.color));
  const nextColor = palette.find((c) => !used.has(c.id));
  const total = drafts.reduce((sum, d) => sum + (Number(d.stock) || 0), 0);
  const valid = drafts.every((d) => /^\d+$/.test(d.stock));
  const update = (index: number, patch: Partial<VariantDraft>) => setDrafts(drafts.map((d, i) => (i === index ? { ...d, ...patch } : d)));

  const save = async () => {
    const variants = drafts.map((d) => ({ color: d.color, stock: Number(d.stock), price_delta: deltaValue(d.price), cost_delta: deltaValue(d.cost) }));
    const result = await adminAction("PATCH", `catalog/products/${productId}/`, { variants });
    if (result.ok) {
      setErrors({ items: [] });
      onSaved();
      return;
    }
    setErrors(listErrors(result.errors, "variants"));
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-fg-muted">
        اگر برای محصول رنگ تعریف کنید، موجودی هر رنگ جداگانه مدیریت می‌شود و «موجودی» کل محصول خودکار جمع موجودی رنگ‌هاست. مشتری باید هنگام خرید یک رنگ انتخاب کند.
      </p>
      {drafts.map((draft, index) => {
        const color = palette.find((c) => c.id === draft.color);
        return (
          <div key={draft.color} className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <ColorDot hex={color?.hex ?? ""} className="size-6" />
            <Select label="رنگ" className="min-w-44" value={String(draft.color)} onChange={(next) => update(index, { color: Number(next) })} options={palette.filter((c) => c.id === draft.color || !used.has(c.id)).map((c) => ({ value: String(c.id), label: c.name, icon: <ColorDot hex={c.hex} className="size-4" /> }))} />
            <NumericInput aria-label="موجودی این رنگ" className={`${variantInput} w-28`} value={draft.stock} onValueChange={(stock) => update(index, { stock })} />
            {!draft.price.open && <button type="button" onClick={() => update(index, { price: { ...noDelta, open: true } })} className="rounded-lg px-2 py-1 text-xs text-primary-ink hover:bg-surface-sunken">قیمت متفاوت برای این رنگ</button>}
            {!draft.cost.open && <button type="button" onClick={() => update(index, { cost: { ...noDelta, open: true } })} className="rounded-lg px-2 py-1 text-xs text-primary-ink hover:bg-surface-sunken">بهای خرید متفاوت</button>}
            <button type="button" aria-label="حذف رنگ" onClick={() => setDrafts(drafts.filter((_, i) => i !== index))} className="rounded-lg p-2 text-danger"><Trash2 className="size-4" /></button>
          </div>
          {draft.price.open && <DeltaFields noun="قیمت" base={num(row, "price")} delta={draft.price} onChange={(price) => update(index, { price })} />}
          {draft.cost.open && <DeltaFields noun="بهای خرید" base={num(row, "cost_price")} delta={draft.cost} onChange={(cost) => update(index, { cost })} />}
          {errors.items[index] && <p role="alert" className="text-xs text-danger">{errors.items[index]}</p>}
          </div>
        );
      })}
      {errors.general && <p role="alert" className="text-xs text-danger">{errors.general}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="soft" disabled={!nextColor} onClick={() => nextColor && setDrafts([...drafts, { color: nextColor.id, stock: "0", price: noDelta, cost: noDelta }])}><Plus className="size-4" />افزودن رنگ</Button>
        {drafts.length > 0 && <span className="text-sm text-fg-muted">مجموع موجودی: <b>{formatNumber(total)}</b></span>}
      </div>
      <div><Button disabled={!valid} onClick={save}>ذخیره‌ی رنگ‌ها و موجودی</Button></div>
    </div>
  );
}

/** Cover thumbnail (the first gallery image) beside the title and SKU. */
function ProductCell({ row }: { row: Row }) {
  const cover = mediaUrl(str(rowsOf(row, "images")[0] ?? {}, "image"));
  return (
    <span className="flex items-center gap-3">
      <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface-sunken text-fg-muted">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of arbitrary backend media
          <img src={cover} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <ImageOff aria-hidden className="size-5" />
        )}
      </span>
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
    <div>
    <div className="flex flex-wrap gap-3">
      {images.map((image, index) => (
        <div key={num(image, "id")} className="relative size-24 overflow-hidden rounded-xl border border-border">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary backend media */}
          <img src={mediaUrl(str(image, "image")) ?? ""} alt="" className="size-full object-cover" />
          {kind === "journal" && index === 0 && <span className="absolute inset-x-0 bottom-0 bg-primary py-0.5 text-center text-[0.65rem] text-primary-fg">تصویر اصلی</span>}
          {kind === "journal" && index > 0 && (
            <button type="button" onClick={() => void makeCover(num(image, "id"))} className="transition-smooth absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-scrim py-1 text-[0.65rem] text-surface hover:bg-primary hover:text-primary-fg">
              <Star className="size-3" />تصویر اصلی شود
            </button>
          )}
          <button type="button" aria-label="حذف تصویر" onClick={async () => { const r = await adminAction("DELETE", `catalog/products/${productId}/images/${num(image, "id")}/`); if (r.ok) onChanged(); }} className="absolute end-1 top-1 rounded-full bg-scrim p-1 text-surface"><Trash2 className="size-3.5" /></button>
        </div>
      ))}
      <label className="transition-smooth flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-xs text-fg-muted hover:border-primary hover:text-primary-ink">
        <Plus className="size-5" />افزودن تصویر
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
      </label>
    </div>
    <FieldError message={serverErrors.of("image") ?? serverErrors.general} />
    </div>
  );
}

const IMAGE_GROUPS: readonly { kind: ImageKind; title: string; hint: string }[] = [
  { kind: "journal", title: "تصاویر ژورنالی", hint: "عکس‌های استودیویی و رسمی محصول؛ اولین عکس، تصویر اصلی محصول است؛ برای تغییر آن روی «تصویر اصلی شود» زیر هر عکس بزنید." },
  { kind: "store", title: "تصاویر فروشگاه", hint: "عکس‌های واقعی محصول از فروشگاه. اگر تصویری اضافه نکنید، زبانه‌ی «فروشگاه» در صفحه‌ی محصول نمایش داده نمی‌شود." },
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
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void adminGet(`catalog/products/${id}/`).then((r) => {
      if (!active) return;
      if (r.ok) setRow(r.data);
      else notify(r);
    });
    return () => {
      active = false;
    };
  }, [id, version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const loaded = id === null || row !== null;
  const summary = row ?? {};
  const hasVariants = rowsOf(summary, "variants").length > 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={id ? "ویرایش محصول" : "محصول جدید"} description={id ? str(summary, "title") : undefined} actions={<Link href="/admin/products" className="text-sm text-primary-ink">بازگشت به لیست</Link>} />
      {id && row && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="قیمت نهایی" value={formatToman(num(summary, "final_price"))} />
          <StatCard label="قیمت خرید" value={formatToman(num(summary, "cost_price"))} />
          <StatCard label="سود هر واحد" value={formatToman(num(summary, "unit_profit"))} />
          <StatCard label="تعداد فروش" value={formatNumber(num(summary, "sold_count"))} />
        </div>
      )}
      {loaded && (
        <Card title="اطلاعات محصول">
          <ResourceForm
            key={`${id}-${version}`}
            fields={hasVariants ? productFields.map((f) => (f.name === "stock" ? { ...f, readOnly: true, hint: "جمع موجودی رنگ‌ها (از بخش رنگ‌ها تغییر دهید)" } : f)) : productFields}
            endpoint="catalog/products/"
            row={row}
            onSaved={(saved) => router.push(id ? "/admin/products" : `/admin/products/${str(saved, "id")}`)}
          />
        </Card>
      )}
      {id && row && (
        <>
          <Card title="رنگ‌ها و موجودی هر رنگ"><VariantsEditor key={version} productId={id} row={summary} onSaved={refresh} /></Card>
          <Card title="تصاویر"><ImagesManager productId={id} row={summary} onChanged={refresh} /></Card>
          <Card title="ویژگی‌ها (برای فیلتر و جدول مشخصات)"><AttributesEditor key={version} productId={id} row={summary} onSaved={refresh} /></Card>
        </>
      )}
    </div>
  );
}
