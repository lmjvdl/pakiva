import type { ReactNode } from "react";

export interface SelectOption {
  value: string;
  label: string;
  /** Secondary line shown under the label. */
  description?: string;
  /** Leading visual (color dot, icon). */
  icon?: ReactNode;
  disabled?: boolean;
}

/** Props shared by `Select` and `MultiSelect`. */
export interface SelectBaseProps {
  options: SelectOption[];
  id?: string;
  /** Accessible name; also the title of the mobile sheet. */
  label: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  loading?: boolean;
  /** Force the search box on/off; by default it appears for long lists. */
  searchable?: boolean;
  /** Remote search: when given, options are not filtered locally. */
  onSearchChange?: (query: string) => void;
  size?: "sm" | "md";
  className?: string;
}
