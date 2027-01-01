import { z } from "zod";

import type { Row } from "@/features/admin/lib/api";

export type FieldKind =
  | "text" | "textarea" | "richtext" | "number" | "price" | "checkbox" | "select" | "multiselect" | "image" | "file" | "datetime" | "date" | "color" | "tags" | "lines" | "password" | "variant";

export interface OptionsSource {
  path: string;
  valueKey?: string;
  labelKey: string;
  /** Second name shown under the label and searched too, e.g. the English name of a brand. */
  detailKey?: string;
  /** Category tree endpoint rendered with depth indentation. */
  tree?: boolean;
  query?: Record<string, string>;
}

/** Every brand picker of the panel; searchable by the Persian and the English name. */
export const brandSource: OptionsSource = { path: "catalog/brands/", labelKey: "name", detailKey: "english_name" };

/** The category tree, for pickers and list filters. */
export const categoryTreeSource: OptionsSource = { path: "catalog/categories/tree/", labelKey: "name", tree: true };

export interface FieldDef {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  options?: { value: string; label: string }[];
  optionsFrom?: OptionsSource;
  hint?: string;
  ltr?: boolean;
  /** For kind "variant": name of the field holding the product whose varieties and colors are offered. */
  variantOf?: string;
  /** Write-only secret: blank on edit means "keep current". */
  secret?: boolean;
  /** Payload key when it differs from `name` (e.g. option lists). */
  payloadKey?: string;
  span?: 1 | 2;
  /** Shown but not editable (value is still submitted). */
  readOnly?: boolean;
  /** Set to false to hide the +/- arrows on a number field (identifiers, codes, free values). */
  stepper?: boolean;
}

export type FormValues = Record<string, unknown>;

/** Build a zod object schema from field definitions. */
export function buildSchema(fields: FieldDef[], isEdit: boolean) {
  const shape: Record<string, z.ZodType> = {};
  for (const field of fields) {
    const required = field.required && !(field.secret && isEdit);
    switch (field.kind) {
      case "checkbox": shape[field.name] = z.boolean(); break;
      case "color": shape[field.name] = z.string().regex(/^#[0-9a-fA-F]{6}$/, "رنگ معتبر انتخاب کنید."); break;
      case "multiselect": shape[field.name] = z.array(z.string()); break;
      case "image":
      case "file": shape[field.name] = z.unknown(); break;
      case "price":
        shape[field.name] = required ? z.string().regex(/^\d+$/, "مبلغ معتبر وارد کنید.") : z.string().regex(/^\d*$/, "مبلغ معتبر وارد کنید.");
        break;
      case "number":
        shape[field.name] = required
          ? z.string().regex(/^-?\d+(\.\d+)?$/, "عدد معتبر وارد کنید.")
          : z.string().regex(/^(-?\d+(\.\d+)?)?$/, "عدد معتبر وارد کنید.");
        break;
      default:
        shape[field.name] = required ? z.string().trim().min(1, "این فیلد الزامی است.") : z.string();
    }
  }
  return z.object(shape);
}

const pad = (n: number) => String(n).padStart(2, "0");

export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Convert an API row into form values. */
export function toFormValues(fields: FieldDef[], row: Row | null): FormValues {
  const values: FormValues = {};
  for (const field of fields) {
    const source = row?.[field.payloadKey ?? field.name];
    switch (field.kind) {
      case "checkbox": values[field.name] = row ? source === true : field.name === "is_active"; break;
      case "multiselect": values[field.name] = Array.isArray(source) ? source.map(String) : []; break;
      case "image":
      case "file": values[field.name] = undefined; break;
      case "datetime": values[field.name] = typeof source === "string" ? toLocalInput(source) : ""; break;
      case "tags": values[field.name] = Array.isArray(source) ? source.join("، ") : ""; break;
      case "lines":
        values[field.name] = Array.isArray(source)
          ? source.map((item) => (typeof item === "object" && item !== null && "value" in item ? String((item as Row).value) : String(item))).join("\n")
          : "";
        break;
      case "password": values[field.name] = ""; break;
      default: values[field.name] = source === null || source === undefined ? "" : String(source);
    }
  }
  return values;
}

const isFileList = (value: unknown): value is FileList => typeof FileList !== "undefined" && value instanceof FileList;

/** Convert form values to a JSON payload (or FormData when a file is attached). */
export function toPayload(fields: FieldDef[], values: FormValues, isEdit: boolean): Record<string, unknown> | FormData {
  const data: Record<string, unknown> = {};
  const files: Record<string, File> = {};
  /** Keys backed by a JSON field on the server: multipart requests must send them as one JSON string. */
  const jsonKeys = new Set<string>();
  for (const field of fields) {
    const key = field.payloadKey ?? field.name;
    if (field.kind === "tags" || field.kind === "lines") jsonKeys.add(key);
    const value = values[field.name];
    switch (field.kind) {
      case "checkbox": data[key] = value === true; break;
      case "multiselect": data[key] = Array.isArray(value) ? value : []; break;
      case "image":
      case "file": {
        const file = isFileList(value) ? value[0] : undefined;
        if (file) files[key] = file;
        break;
      }
      case "variant": data[key] = value ? Number(value) : null; break;
      case "price":
      case "number": {
        const text = String(value ?? "");
        if (text !== "") data[key] = Number(text);
        else if (!field.required) data[key] = null;
        break;
      }
      case "datetime": data[key] = value ? new Date(String(value)).toISOString() : null; break;
      case "tags": data[key] = String(value ?? "").split(/[,،]/).map((t) => t.trim()).filter(Boolean); break;
      case "lines": data[key] = String(value ?? "").split("\n").map((t) => t.trim()).filter(Boolean).map((v) => ({ value: v })); break;
      default: {
        const text = String(value ?? "");
        if (field.secret && isEdit && text === "") break;
        data[key] = text;
      }
    }
  }
  if (Object.keys(files).length === 0) return data;
  const form = new FormData();
  for (const [key, value] of Object.entries(data)) {
    if (value === null) continue;
    if (jsonKeys.has(key)) form.set(key, JSON.stringify(value));
    else if (Array.isArray(value)) for (const item of value) form.append(key, typeof item === "object" ? JSON.stringify(item) : String(item));
    else form.set(key, String(value));
  }
  for (const [key, file] of Object.entries(files)) form.set(key, file);
  return form;
}
