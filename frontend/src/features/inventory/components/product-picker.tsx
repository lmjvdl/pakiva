"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Select } from "@/components/ui/select";
import { formatNumber } from "@/lib/format";
import { adminList, withQuery, type Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";

const SEARCH_DELAY_MS = 250;
const PAGE_SIZE = "20";

interface ProductPickerProps {
  label: string;
  value: Row | null;
  onChange: (product: Row | null) => void;
  invalid?: boolean;
}

/** Search-as-you-type product select backed by the warehouse list (so colors and stock come along). */
export function ProductPicker({ label, value, onChange, invalid }: ProductPickerProps) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const known = useRef(new Map<string, Row>());

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      void adminList(withQuery("inventory/stock/", { search: query || undefined, page_size: PAGE_SIZE })).then((result) => {
        if (!active) return;
        setLoading(false);
        if (result.ok) {
          result.data.results.forEach((row) => known.current.set(str(row, "id"), row));
          setFound(result.data.results);
        }
      });
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const options = useMemo(() => {
    const rows = value && !found.some((row) => str(row, "id") === str(value, "id")) ? [value, ...found] : found;
    return rows.map((row) => ({ value: str(row, "id"), label: str(row, "title"), description: `${str(row, "sku")} · موجودی ${formatNumber(num(row, "stock"))}` }));
  }, [found, value]);

  return (
    <Select
      label={label}
      value={value ? str(value, "id") : ""}
      onChange={(id) => onChange(id ? (known.current.get(id) ?? (value && str(value, "id") === id ? value : null)) : null)}
      options={options}
      loading={loading}
      searchable
      onSearchChange={setQuery}
      placeholder="جستجوی کالا با نام یا کد"
      invalid={invalid}
    />
  );
}
