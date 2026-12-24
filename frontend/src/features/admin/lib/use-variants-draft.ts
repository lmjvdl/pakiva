"use client";

import { useState } from "react";

import type { Row } from "@/features/admin/lib/api";
import { str } from "@/features/admin/lib/row";
import { listErrors, type ListErrors } from "@/features/admin/lib/server-errors";
import { changeMode, draftProblem, groupsFrom, modeOf, variantsPayload, type GroupDraft, type VariantMode } from "@/features/admin/lib/variant-drafts";

const NO_ERRORS: ListErrors = { items: [] };

const startFrom = (row: Row) => {
  const groups = groupsFrom(row);
  return { groups, mode: modeOf(groups), title: str(row, "option_title"), errors: NO_ERRORS, dirty: false };
};

/** Unsaved varieties, colors and stock of a product. Lives in the product form, so one save button sends everything. */
export function useVariantsDraft(row: Row) {
  const [state, setState] = useState(() => startFrom(row));
  const { groups, mode, title, errors, dirty } = state;
  const edit = (patch: Partial<typeof state>) => setState((current) => ({ ...current, errors: NO_ERRORS, ...patch, dirty: true }));
  return {
    groups, mode, title, errors, dirty,
    problem: dirty && mode ? draftProblem(groups, mode) : null,
    setGroups: (next: GroupDraft[]) => edit({ groups: next }),
    setTitle: (next: string) => edit({ title: next }),
    setMode: (next: VariantMode, colorName: (id: number) => string) => edit({ mode: next, groups: changeMode(groups, mode, next, colorName) }),
    /** Back to a product that is not divided; only offered while no variety has been saved. */
    clear: () => setState(startFrom(row)),
    /** What to send with the product; empty while nothing was changed, so a save never overwrites stock sold meanwhile. */
    payload: () => (dirty && mode ? { option_title: mode === "color" ? "" : title.trim(), variants: variantsPayload(groups, mode) } : {}),
    showErrors: (serverErrors: unknown) => setState((current) => ({ ...current, errors: listErrors(serverErrors, "variants") })),
    reset: (saved: Row) => setState(startFrom(saved)),
  };
}

export type VariantsDraft = ReturnType<typeof useVariantsDraft>;
