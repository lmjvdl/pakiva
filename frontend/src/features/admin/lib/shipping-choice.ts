import type { Option } from "@/features/admin/lib/use-options";

export const SHIPPING_MODES = [
  { value: "default", label: "پیش‌فرض (پست و تیپاکس)" },
  { value: "tipax", label: "فقط تیپاکس (معمولی و پس‌کرایه)" },
  { value: "freight_tipax", label: "باربری یا تیپاکس" },
  { value: "special", label: "خاص (باربری، با هماهنگی)" },
];

/** Names short enough for a table column; the full one stands under them in the open list. */
const SHORT_LABELS: Record<string, string> = { default: "پیش‌فرض", tipax: "تیپاکس", freight_tipax: "باربری/تیپاکس", special: "باربری" };

export const shortShippingLabel = (mode: string): string => SHORT_LABELS[mode] ?? mode;

const FREIGHT_MODES = new Set(["freight_tipax", "special"]);

/** One value for a shipping mode together with the freight method it needs. */
export const shippingChoice = (mode: string, provider: string): string => (FREIGHT_MODES.has(mode) && provider ? `${mode}:${provider}` : mode);

/** Every mode for a table cell; the ones with freight once per freight method, so a single pick is always complete. */
export function shippingChoices(providers: Option[]): Option[] {
  return SHIPPING_MODES.flatMap(({ value, label: description }) => {
    const label = shortShippingLabel(value);
    if (!FREIGHT_MODES.has(value) || providers.length === 0) return [{ value, label, description }];
    return providers.map((provider) => ({ value: shippingChoice(value, provider.value), label, description: `${provider.label} — ${description}` }));
  });
}

/** The product fields a choice stands for. */
export function shippingFields(choice: string): { shipping_mode: string; special_shipping_provider: number | null } {
  const [mode = "", provider] = choice.split(":");
  return { shipping_mode: mode, special_shipping_provider: provider ? Number(provider) : null };
}
