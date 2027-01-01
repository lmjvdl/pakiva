"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { useAccountTours } from "@/features/onboarding/lib/seen-tours-context";
import { hasSeenTour, markTourSeen, subscribeToTours } from "@/features/onboarding/lib/tour-store";
import type { TourConfig, TourStep } from "@/features/onboarding/lib/types";

const AUTO_START_DELAY_MS = 500;

const selectorFor = (target: string): string => `[data-tour="${target}"]`;
const isOnPage = (step: TourStep): boolean => document.querySelector(selectorFor(step.target)) !== null;

export interface TourController {
  active: boolean;
  step: TourStep | null;
  index: number;
  total: number;
  isLast: boolean;
  next: () => void;
  back: () => void;
  /** Close the tour; it was remembered as seen when it opened. */
  skip: () => void;
  /** Start (or restart) the tour on demand, e.g. from a "guide" button. */
  start: () => void;
}

interface UseTourOptions extends TourConfig {
  /** Hold the automatic first-visit start until the page content (the tour targets) is rendered. */
  ready?: boolean;
}

/** First-visit guided tour: starts by itself once per person when `ready`, then only through `start()`. */
export function useTour({ id, version = 1, steps, ready = true }: UseTourOptions): TourController {
  const account = useAccountTours();
  const { remember } = account;
  const seenHere = useSyncExternalStore(subscribeToTours, () => hasSeenTour(id, version), () => true);
  const seen = seenHere || (account.seen[id] ?? 0) >= version;
  const [run, setRun] = useState<{ steps: TourStep[]; index: number } | null>(null);

  const start = useCallback(() => {
    const available = steps.filter(isOnPage);
    if (available.length === 0) return;
    setRun({ steps: available, index: 0 });
    // Remembered as soon as it appears: leaving the page half-way must not bring it back.
    markTourSeen(id, version);
    remember(id, version);
  }, [steps, id, version, remember]);

  useEffect(() => {
    if (!ready || seen) return;
    const timer = window.setTimeout(start, AUTO_START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, seen, start]);

  const finish = useCallback(() => setRun(null), []);

  const next = useCallback(() => {
    if (!run) return;
    if (run.index >= run.steps.length - 1) finish();
    else setRun({ ...run, index: run.index + 1 });
  }, [run, finish]);

  const back = useCallback(() => {
    if (run && run.index > 0) setRun({ ...run, index: run.index - 1 });
  }, [run]);

  return {
    active: run !== null,
    step: run?.steps[run.index] ?? null,
    index: run?.index ?? 0,
    total: run?.steps.length ?? 0,
    isLast: run ? run.index === run.steps.length - 1 : false,
    next,
    back,
    skip: finish,
    start,
  };
}
