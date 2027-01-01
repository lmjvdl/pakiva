import { Select } from "@/components/ui/select";
import { ProductFilters } from "@/features/admin/components/product-filters";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { categoryTreeSource } from "@/features/admin/lib/fields";
import type { FilterChanges, FilterValues } from "@/features/catalog/lib/facet-params";

export const counterOrders = [
  { value: "-sold_count", label: "پرفروش‌ترین" }, { value: "-created_at", label: "جدیدترین" }, { value: "final_price", label: "ارزان‌ترین" },
  { value: "-final_price", label: "گران‌ترین" }, { value: "-stock", label: "بیشترین موجودی" }, { value: "title", label: "نام کالا" },
];

interface CounterFiltersProps {
  query: string;
  category: string;
  onCategory: (category: string) => void;
  ordering: string;
  onOrdering: (ordering: string) => void;
  values: FilterValues;
  onChange: (changes: FilterChanges) => void;
}

/** Category, order and the full product filters of the counter. */
export function CounterFilters({ query, category, onCategory, ordering, onOrdering, values, onChange }: CounterFiltersProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3">
      <FilterSelect label="دسته" value={category} source={categoryTreeSource} onChange={onCategory} />
      <Select label="ترتیب" size="sm" className="min-w-36" value={ordering} onChange={onOrdering} options={counterOrders} />
      <ProductFilters endpoint="inventory/stock/" context={{ search: query || undefined, category: category || undefined }} values={values} onChange={onChange} />
    </div>
  );
}
