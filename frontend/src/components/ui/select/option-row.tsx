import { Check } from "lucide-react";

import { cn } from "@/lib/cn";
import type { SelectOption } from "./types";

interface OptionRowProps {
  id: string;
  option: SelectOption;
  selected: boolean;
  active: boolean;
  multiple: boolean;
  onPick: () => void;
  onHover: () => void;
}

/** One listbox row; multi mode shows a checkbox-style mark, single mode a trailing check. */
export function OptionRow({ id, option, selected, active, multiple, onPick, onHover }: OptionRowProps) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={option.disabled}
      data-active={active}
      onPointerDown={(event) => event.preventDefault()}
      onClick={option.disabled ? undefined : onPick}
      onPointerMove={option.disabled ? undefined : onHover}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm sm:min-h-10",
        active && "bg-surface-sunken",
        selected && "text-primary-ink",
        option.disabled && "cursor-not-allowed opacity-40",
      )}
    >
      {multiple && (
        <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-md border", selected ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface")}>
          {selected && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      )}
      {option.icon}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", selected && "font-bold")}>{option.label}</span>
        {option.description && <span className="block truncate text-xs text-fg-muted">{option.description}</span>}
      </span>
      {!multiple && selected && <Check aria-hidden className="size-4 shrink-0 text-primary" />}
    </li>
  );
}
