"use client";

import { useCallback, useState } from "react";

import { DEFAULT_PAPER, findPaper, type Orientation, type PaperId } from "@/features/documents/lib/paper";

const STORAGE_KEY = "print.paper";

interface Stored {
  paper: PaperId;
  orientation: Orientation;
}

function read(): Stored {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (typeof raw === "object" && raw !== null && "paper" in raw && "orientation" in raw) {
      return { paper: findPaper(String(raw.paper)).id, orientation: raw.orientation === "landscape" ? "landscape" : "portrait" };
    }
  } catch {
    // unreadable or blocked storage: start from the default
  }
  return { paper: DEFAULT_PAPER, orientation: "portrait" };
}

/** The user's paper size and orientation, remembered between documents. Only used after the document loaded in the browser. */
export function usePaperChoice() {
  const [choice, setChoice] = useState<Stored>(read);
  const update = useCallback((next: Stored) => {
    setChoice(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // the choice still applies for this page
    }
  }, []);
  return {
    paperId: choice.paper,
    orientation: choice.orientation,
    setPaperId: (paper: PaperId) => update({ ...choice, paper }),
    setOrientation: (orientation: Orientation) => update({ ...choice, orientation }),
  };
}
