"use client";

import { createContext, useContext } from "react";

import { findPaper, paperGeometry, type PaperGeometry } from "@/features/documents/lib/paper";

/** Geometry of the sheet being rendered; sheets outside a print frame (tests, previews) behave like A4. */
export const PaperContext = createContext<PaperGeometry>(paperGeometry(findPaper("a4"), "portrait"));

export function usePaper(): PaperGeometry {
  return useContext(PaperContext);
}
