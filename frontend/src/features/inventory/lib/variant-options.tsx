import { ColorDot } from "@/components/ui/color-dot";
import type { SelectOption } from "@/components/ui/select/types";
import { formatNumber } from "@/lib/format";
import type { Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";

/** Label of the select that picks one unit of a divided product. */
export const VARIANT_FIELD = "تنوع / رنگ";

/** Select options of a product's units, each with its stock. */
export const variantOptions = (variants: Row[]): SelectOption[] =>
  variants.map((variant) => ({
    value: str(variant, "id"), label: str(variant, "variant_label"),
    description: "stock" in variant ? `موجودی ${formatNumber(num(variant, "stock"))}` : undefined,
    icon: str(variant, "color_hex") ? <ColorDot hex={str(variant, "color_hex")} className="size-4" /> : undefined,
  }));

/** `title — unit` of a ledger, sale or stocktake line. */
export const lineTitle = (line: Row, titleKey: string): string => [str(line, titleKey), str(line, "variant_label")].filter(Boolean).join(" — ");
