import type { Row } from "@/features/admin/lib/api";

export const str = (row: Row, key: string): string => {
  const value = row[key];
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
};

export const num = (row: Row, key: string): number => {
  const value = row[key];
  return typeof value === "number" ? value : Number(value) || 0;
};

export const bool = (row: Row, key: string): boolean => row[key] === true;

export const rows = (row: Row, key: string): Row[] => {
  const value = row[key];
  return Array.isArray(value) ? value.filter((v): v is Row => typeof v === "object" && v !== null && !Array.isArray(v)) : [];
};

export const record = (row: Row, key: string): Row => {
  const value = row[key];
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Row) : {};
};
