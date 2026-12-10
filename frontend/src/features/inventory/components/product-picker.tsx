"use client";

import { useMemo, useState } from "react";

import { Select } from "@/components/ui/select";
import { formatNumber } from "@/lib/format";
import type { Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { useStockSearch } from "@/features/inventory/hooks/use-stock-search";

interface ProductPickerProps {
  label: string;
  value: Row | null;
  onChange: (product: Row | null) => void;
  invalid?: boolean;
}

/** Search-as-you-type product select backed by the warehouse list (so colors and stock come along). */
export function ProductPicker({ label, value, onChange, invalid }: ProductPickerProps) {
  const [query, setQuery] = useState("");
  const { rows: found, loading } = useStockSearch(query, { pageSize: "20" });

  const options = useMemo(() => {
    const rows = value && !found.some((row) => str(row, "id") === str(value, "id")) ? [value, ...found] : found;
    return rows.map((row) => ({ value: str(row, "id"), label: str(row, "title"), description: `${str(row, "sku")} · موجودی ${formatNumber(num(row, "stock"))}` }));
  }, [found, value]);

  return (
    <Select
      label={label}
      value={value ? str(value, "id") : ""}
      onChange={(id) => onChange(id ? (found.find((row) => str(row, "id") === id) ?? (value && str(value, "id") === id ? value : null)) : null)}
      options={options}
      loading={loading}
      searchable
      onSearchChange={setQuery}
      placeholder="جستجوی کالا با نام یا کد"
      invalid={invalid}
    />
  );
}
