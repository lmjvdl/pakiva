"use client";

import { ChevronDown, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import type { Column } from "@/features/admin/components/ui/data-table";
import { Modal } from "@/features/admin/components/ui/modal";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, adminGet, adminGetAny, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, str } from "@/features/admin/lib/row";

interface TreeNode {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  depth: number;
  is_active: boolean;
  children: TreeNode[];
}

const treeSchema: z.ZodType<TreeNode[]> = z.array(
  z.lazy((): z.ZodType<TreeNode> => z.object({ id: z.number(), name: z.string(), slug: z.string(), icon: z.string().nullable(), depth: z.number(), is_active: z.boolean(), children: treeSchema })),
);

const categoryFields: FieldDef[] = [
  { name: "name", label: "نام دسته‌بندی", kind: "text", required: true },
  { name: "slug", label: "نامک (slug)", kind: "text", required: true, ltr: true },
  { name: "parent", label: "دسته‌ی والد", kind: "select", optionsFrom: { path: "catalog/categories/tree/", labelKey: "name", tree: true }, hint: "خالی = دسته‌ی اصلی" },
  { name: "sort_order", label: "ترتیب نمایش", kind: "number" },
  { name: "icon", label: "آیکون", kind: "image" },
  { name: "image", label: "تصویر", kind: "image" },
  { name: "is_active", label: "فعال", kind: "checkbox" },
  { name: "description", label: "توضیحات", kind: "textarea", span: 2 },
  { name: "meta_title", label: "عنوان سئو", kind: "text", span: 2 },
  { name: "meta_description", label: "توضیحات سئو", kind: "textarea", span: 2 },
];

interface TreeActions {
  onAdd: (parent: TreeNode) => void;
  onEdit: (node: TreeNode) => void;
  onToggle: (node: TreeNode) => void;
  onDelete: (node: TreeNode) => void;
}

/** Icon-only row action: a 40px touch target on phones, compact from `sm` up. */
const TREE_ACTION = "grid size-10 place-items-center rounded-lg sm:size-8";

function TreeItem({ node, onAdd, onEdit, onToggle, onDelete }: TreeActions & { node: TreeNode }) {
  const [open, setOpen] = useState(node.depth < 1);
  const hasChildren = node.children.length > 0;
  return (
    <li>
      <div className="transition-smooth group flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-2 py-1.5 hover:bg-surface-sunken">
        <button type="button" aria-label="باز/بسته" onClick={() => setOpen((v) => !v)} className={cn("grid size-9 place-items-center", !hasChildren && "invisible")}>
          <ChevronDown className={cn("transition-smooth size-4", !open && "-rotate-90")} />
        </button>
        <span className={cn("relative size-8 shrink-0 overflow-hidden rounded-lg", !node.is_active && "opacity-50")}><MediaImage src={node.icon} alt="" sizes="32px" /></span>
        <div className="flex min-w-0 flex-1 basis-28 flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("break-words text-sm font-medium", !node.is_active && "text-fg-muted")}>{node.name}</span>
          {!node.is_active && <ToneBadge>غیرفعال</ToneBadge>}
          <ToneBadge>{formatNumber(node.children.length)} زیرمجموعه</ToneBadge>
        </div>
        <div className="ms-auto flex items-center opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <button type="button" aria-label="افزودن زیرمجموعه" title="افزودن زیرمجموعه" onClick={() => onAdd(node)} className={cn(TREE_ACTION, "text-primary-ink hover:bg-primary-soft")}><Plus className="size-4" /></button>
          <button type="button" aria-label={node.is_active ? "غیرفعال کردن" : "فعال کردن"} title={node.is_active ? "غیرفعال کردن" : "فعال کردن"} onClick={() => onToggle(node)} className={cn(TREE_ACTION, "hover:bg-surface-raised")}>
            {node.is_active ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
          </button>
          <button type="button" aria-label="ویرایش" onClick={() => onEdit(node)} className={cn(TREE_ACTION, "hover:bg-surface-raised")}><Pencil className="size-4" /></button>
          <button type="button" aria-label="حذف" onClick={() => onDelete(node)} className={cn(TREE_ACTION, "text-danger hover:bg-danger/10")}><Trash2 className="size-4" /></button>
        </div>
      </div>
      {hasChildren && open && (
        <ul className="ms-3 border-s border-border ps-1 sm:ms-6 sm:ps-2">
          {node.children.map((child) => <TreeItem key={child.id} node={child} onAdd={onAdd} onEdit={onEdit} onToggle={onToggle} onDelete={onDelete} />)}
        </ul>
      )}
    </li>
  );
}

/** Unlimited-depth category tree editor. */
export function CategoriesScreen() {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState<{ row: Row | null; defaults?: Row } | null>(null);
  const [deleting, setDeleting] = useState<TreeNode | null>(null);

  useEffect(() => {
    let active = true;
    void adminGetAny("catalog/categories/tree/", treeSchema).then((r) => active && r.ok && setTree(r.data));
    return () => {
      active = false;
    };
  }, [version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const edit = async (node: TreeNode) => {
    const result = await adminGet(`catalog/categories/${node.id}/`);
    if (result.ok) setDialog({ row: result.data });
  };
  const toggleActive = async (node: TreeNode) => {
    const result = await adminAction("PATCH", `catalog/categories/${node.id}/`, { is_active: !node.is_active });
    if (result.ok) reload();
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    const result = await adminAction("DELETE", `catalog/categories/${deleting.id}/`);
    setDeleting(null);
    if (result.ok) reload();
  };

  return (
    <div>
      <PageHeader title="دسته‌بندی‌ها" description="درخت دسته‌بندی با هر تعداد سطح؛ برای هر دسته می‌توانید زیرمجموعه بسازید." actions={<Button onClick={() => setDialog({ row: null })}><Plus className="size-4" />دسته‌ی اصلی جدید</Button>} />
      <div className="rounded-card border border-border bg-surface-raised p-3">
        {tree.length === 0 ? <p className="p-6 text-center text-sm text-fg-muted">هنوز دسته‌بندی‌ای ساخته نشده است.</p> : (
          <ul>{tree.map((node) => <TreeItem key={node.id} node={node} onAdd={(parent) => setDialog({ row: null, defaults: { parent: parent.id, is_active: true } })} onEdit={edit} onToggle={toggleActive} onDelete={setDeleting} />)}</ul>
        )}
      </div>
      <Modal open={dialog !== null} onClose={() => setDialog(null)} title={dialog?.row ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}>
        {dialog && <ResourceForm fields={categoryFields} endpoint="catalog/categories/" row={dialog.row} defaults={dialog.defaults} onSaved={() => { setDialog(null); reload(); }} />}
      </Modal>
      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="حذف دسته‌بندی">
        <p className="mb-5 text-sm text-fg-muted">«{deleting?.name}» برای همیشه حذف می‌شود. دسته‌ای که زیرمجموعه یا محصول دارد حذف نمی‌شود؛ برای پنهان کردن آن از سایت، آن را غیرفعال کنید.</p>
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDeleting(null)}>انصراف</Button><Button onClick={confirmDelete} className="bg-danger hover:bg-danger">حذف</Button></div>
      </Modal>
    </div>
  );
}

const attributeKinds = [
  { value: "text", label: "متن" }, { value: "number", label: "عدد" }, { value: "boolean", label: "بله/خیر" }, { value: "choice", label: "انتخابی (لیست گزینه)" },
];

export function AttributesScreen() {
  const fields: FieldDef[] = [
    { name: "name", label: "نام ویژگی", kind: "text", required: true },
    { name: "slug", label: "نامک (در URL فیلتر)", kind: "text", required: true, ltr: true },
    { name: "kind", label: "نوع", kind: "select", required: true, options: attributeKinds },
    { name: "unit", label: "واحد", kind: "text", hint: "مثلاً میلی‌لیتر" },
    { name: "sort_order", label: "ترتیب", kind: "number" },
    { name: "is_filterable", label: "قابل فیلتر در فروشگاه", kind: "checkbox" },
    { name: "options", label: "گزینه‌ها (هر خط یک گزینه، فقط نوع انتخابی)", kind: "lines", span: 2 },
    { name: "categories", label: "فقط برای این دسته‌ها (خالی = همه)", kind: "multiselect", span: 2, optionsFrom: { path: "catalog/categories/tree/", labelKey: "name", tree: true } },
  ];
  const columns: Column[] = [
    { key: "name", label: "ویژگی" }, { key: "slug", label: "نامک", className: "font-mono text-xs" },
    { key: "kind", label: "نوع", render: (r) => attributeKinds.find((k) => k.value === str(r, "kind"))?.label ?? str(r, "kind") },
    { key: "options", label: "گزینه‌ها", render: (r) => (Array.isArray(r.options) ? formatNumber(r.options.length) : "—") },
    { key: "is_filterable", label: "فیلتر", render: (r) => (bool(r, "is_filterable") ? "بله" : "خیر") },
    { key: "sort_order", label: "ترتیب", render: (r) => formatNumber(num(r, "sort_order")) },
  ];
  return <ResourceCrud title="ویژگی‌های محصول" description="ویژگی‌ها در فیلتر فروشگاه و جدول مشخصات محصول استفاده می‌شوند." endpoint="catalog/attributes/" columns={columns} fields={fields} searchable wide />;
}
