"use client";

import { ChevronDown, Loader2, Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { OptionRow } from "./option-row";
import { normalize } from "./normalize";
import type { SelectBaseProps } from "./types";
import { useAnchorPosition } from "@/lib/use-anchor-position";
import { KEYBOARD_SAFE_ATTRIBUTE, keyboardSheetStyle, useKeyboardInset } from "@/lib/use-keyboard-inset";
import { useMediaQuery } from "@/lib/use-media-query";

const SEARCH_THRESHOLD = 8;
const TYPEAHEAD_MS = 600;

export interface DropdownProps extends SelectBaseProps {
  multiple: boolean;
  selected: string[];
  onToggle: (value: string) => void;
  /** Trigger content; receives nothing when empty so the placeholder shows. */
  display: ReactNode;
  onClear?: () => void;
  onSelectAll?: (values: string[]) => void;
}

const text = {
  search: "جستجو...",
  empty: "موردی یافت نشد",
  loading: "در حال بارگذاری...",
  clear: "پاک کردن",
  selectAll: "انتخاب همه",
  done: "تأیید",
  selected: "مورد انتخاب شده",
  close: "بستن",
} as const;

/** Shared engine: combobox trigger plus a popover (desktop) or bottom sheet (mobile) listbox with full keyboard support. */
export function Dropdown(props: DropdownProps) {
  const { options, label, placeholder, disabled, invalid, loading, searchable, onSearchChange, size = "md", className, multiple, selected, onToggle, display, onClear, onSelectAll } = props;
  const uid = useId();
  const id = props.id ?? uid;
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const desktop = useMediaQuery("(min-width: 640px)");
  const position = useAnchorPosition(anchorRef, open, desktop);
  const keyboardInset = useKeyboardInset();
  const showSearch = searchable ?? (Boolean(onSearchChange) || options.length >= SEARCH_THRESHOLD);

  const visible = useMemo(() => {
    const needle = normalize(query);
    if (onSearchChange || !needle) return options;
    return options.filter((option) => normalize(`${option.label} ${option.description ?? ""}`).includes(needle));
  }, [options, query, onSearchChange]);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    setQuery("");
    onSearchChange?.("");
    if (restoreFocus) triggerRef.current?.focus();
  }, [onSearchChange]);

  const openPanel = () => {
    if (disabled) return;
    const first = options.findIndex((option) => selected.includes(option.value) && !option.disabled);
    setActiveIndex(first >= 0 ? first : options.findIndex((option) => !option.disabled));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    (showSearch ? searchRef.current : panelRef.current)?.focus({ preventScroll: true });
  }, [open, showSearch]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !anchorRef.current?.contains(target)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    if (!desktop) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.body.style.overflow = "";
    };
  }, [open, desktop, close]);

  useEffect(() => {
    if (open && activeIndex >= 0) document.getElementById(`${id}-opt-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, id]);

  const step = (from: number, dir: 1 | -1): number => {
    for (let i = from + dir; i >= 0 && i < visible.length; i += dir) if (!visible[i]?.disabled) return i;
    return from;
  };

  const pick = (index: number) => {
    const option = visible[index];
    if (!option || option.disabled) return;
    onToggle(option.value);
    if (!multiple) close(true);
  };

  const onTriggerKey = (event: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openPanel();
    }
  };

  const onPanelKey = (event: KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown": event.preventDefault(); setActiveIndex((i) => step(i, 1)); return;
      case "ArrowUp": event.preventDefault(); setActiveIndex((i) => step(i, -1)); return;
      case "Home": if (!showSearch) { event.preventDefault(); setActiveIndex(step(-1, 1)); } return;
      case "End": if (!showSearch) { event.preventDefault(); setActiveIndex(step(visible.length, -1)); } return;
      case "Enter": event.preventDefault(); pick(activeIndex); return;
      case "Escape": event.preventDefault(); event.stopPropagation(); close(true); return;
      case "Tab": close(false); return;
    }
    if (!showSearch && event.key.length === 1) {
      const now = Date.now();
      const ta = typeahead.current;
      ta.text = now - ta.at > TYPEAHEAD_MS ? event.key : ta.text + event.key;
      ta.at = now;
      const hit = visible.findIndex((option) => !option.disabled && normalize(option.label).startsWith(normalize(ta.text)));
      if (hit >= 0) setActiveIndex(hit);
    }
  };

  const onSearch = (value: string) => {
    setQuery(value);
    onSearchChange?.(value);
    setActiveIndex(-1);
  };

  const hasValue = selected.length > 0;
  const canClear = Boolean(onClear) && hasValue && !disabled;
  const panelClass = desktop
    ? "fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-card animate-fade-up"
    : "fixed inset-x-0 bottom-0 z-50 flex max-h-[80dvh] flex-col rounded-t-3xl border border-border bg-surface-raised pb-[env(safe-area-inset-bottom)] shadow-card animate-fade-up";

  const panel = (
    <>
      {!desktop && <div className="fixed inset-0 z-50 animate-fade-up bg-scrim backdrop-blur-sm" aria-hidden />}
      <div
        ref={panelRef}
        tabIndex={-1}
        onKeyDown={onPanelKey}
        style={desktop ? position : keyboardSheetStyle(keyboardInset)}
        {...{ [KEYBOARD_SAFE_ATTRIBUTE]: "" }}
        className={cn(panelClass, "outline-none")}
      >
        {!desktop && (
          <header className="flex items-center justify-between px-4 pt-3">
            <h2 className="font-bold">{label}</h2>
            <button type="button" aria-label={text.close} onClick={() => close(true)} className="grid size-11 place-items-center rounded-full hover:bg-surface-sunken"><X className="size-5" /></button>
          </header>
        )}
        {showSearch && (
          <div className="relative p-2">
            <Search aria-hidden className="pointer-events-none absolute start-5 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
            <input
              ref={searchRef}
              type="search"
              role="searchbox"
              aria-label={text.search}
              aria-controls={listId}
              aria-activedescendant={activeIndex >= 0 ? `${id}-opt-${activeIndex}` : undefined}
              value={query}
              onChange={(event) => onSearch(event.target.value)}
              placeholder={text.search}
              className="h-11 w-full rounded-xl border border-border bg-surface ps-9 pe-3 text-base outline-none transition-smooth focus:border-primary sm:h-10 sm:text-sm"
            />
          </div>
        )}
        <ul id={listId} role="listbox" aria-label={label} aria-multiselectable={multiple || undefined} aria-activedescendant={showSearch || activeIndex < 0 ? undefined : `${id}-opt-${activeIndex}`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
          {visible.length === 0 && <li className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-fg-muted">{loading && <Loader2 className="size-4 animate-spin" />}{loading ? text.loading : text.empty}</li>}
          {visible.map((option, index) => (
            <OptionRow key={option.value} id={`${id}-opt-${index}`} option={option} multiple={multiple} selected={selected.includes(option.value)} active={index === activeIndex} onPick={() => pick(index)} onHover={() => setActiveIndex(index)} />
          ))}
        </ul>
        {multiple && (
          <footer className="flex items-center gap-2 border-t border-border p-2 text-xs">
            <span className="flex-1 ps-2 text-fg-muted">{formatNumber(selected.length)} {text.selected}</span>
            {onSelectAll && visible.length > 0 && <button type="button" onClick={() => onSelectAll(visible.filter((o) => !o.disabled).map((o) => o.value))} className="h-9 rounded-lg px-3 text-primary-ink hover:bg-surface-sunken">{text.selectAll}</button>}
            {onClear && hasValue && <button type="button" onClick={onClear} className="h-9 rounded-lg px-3 text-danger hover:bg-surface-sunken">{text.clear}</button>}
            {!desktop && <button type="button" onClick={() => close(true)} className="h-9 rounded-lg bg-primary px-4 text-primary-fg">{text.done}</button>}
          </footer>
        )}
      </div>
    </>
  );

  return (
    <div ref={anchorRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => (open ? close(false) : openPanel())}
        onKeyDown={onTriggerKey}
        className={cn(
          "transition-smooth flex w-full items-center gap-2 rounded-xl border bg-surface text-start text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50",
          size === "sm" ? "min-h-9 px-2.5 py-1" : "min-h-11 px-3 py-1.5 sm:min-h-10",
          invalid ? "border-danger" : open ? "border-primary" : "border-border hover:border-fg-muted",
          canClear && "pe-9",
        )}
      >
        <span className={cn("flex min-w-0 flex-1 items-center gap-1.5", !hasValue && "text-fg-muted")}>{hasValue ? display : placeholder}</span>
        {loading && !open ? <Loader2 aria-hidden className="size-4 shrink-0 animate-spin text-fg-muted" /> : null}
        <ChevronDown aria-hidden className={cn("transition-smooth size-4 shrink-0 text-fg-muted", open && "rotate-180")} />
      </button>
      {canClear && (
        <button type="button" aria-label={text.clear} onClick={onClear} className="absolute inset-y-0 end-8 my-auto grid size-7 place-items-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg"><X className="size-3.5" /></button>
      )}
      {open && createPortal(panel, document.body)}
    </div>
  );
}
