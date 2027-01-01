import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SeenToursProvider } from "@/features/onboarding/lib/seen-tours-context";
import { hasSeenTour, markTourSeen } from "@/features/onboarding/lib/tour-store";
import type { TourStep } from "@/features/onboarding/lib/types";

import { useTour } from "./use-tour";

const adminSend = vi.hoisted(() => vi.fn());
vi.mock("@/features/admin/lib/api", () => ({ adminSend }));

const steps: TourStep[] = [
  { target: "one", title: "اول", body: "الف" },
  { target: "two", title: "دوم", body: "ب" },
  { target: "three", title: "سوم", body: "ج" },
];

function mountTargets(...names: string[]) {
  for (const name of names) {
    const element = document.createElement("div");
    element.dataset.tour = name;
    document.body.appendChild(element);
  }
}

describe("useTour", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    document.body.innerHTML = "";
    mountTargets("one", "two", "three");
  });
  afterEach(() => vi.useRealTimers());

  const render = (options: { ready?: boolean; version?: number; list?: TourStep[] } = {}) =>
    renderHook((props: typeof options) => useTour({ id: "t", steps: props.list ?? steps, ready: props.ready, version: props.version }), { initialProps: options });

  it("starts by itself on the first visit once the page is ready", () => {
    const { result } = render();
    expect(result.current.active).toBe(false);
    act(() => vi.advanceTimersByTime(600));
    expect(result.current.active).toBe(true);
    expect(result.current.step?.title).toBe("اول");
    expect(result.current.total).toBe(3);
  });

  it("waits for the page to be ready", () => {
    const { result, rerender } = render({ ready: false });
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.active).toBe(false);
    rerender({ ready: true });
    act(() => vi.advanceTimersByTime(600));
    expect(result.current.active).toBe(true);
  });

  it("walks through the steps and is never shown again after finishing", () => {
    const { result, rerender } = render();
    act(() => vi.advanceTimersByTime(600));
    act(() => result.current.next());
    expect(result.current.index).toBe(1);
    act(() => result.current.back());
    expect(result.current.index).toBe(0);
    act(() => result.current.next());
    act(() => result.current.next());
    expect(result.current.isLast).toBe(true);
    act(() => result.current.next());
    expect(result.current.active).toBe(false);
    expect(hasSeenTour("t")).toBe(true);
    rerender({});
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.active).toBe(false);
  });

  it("is not shown again when the page was left half-way", () => {
    const first = render();
    act(() => vi.advanceTimersByTime(600));
    expect(first.result.current.active).toBe(true);
    first.unmount();
    const second = render();
    act(() => vi.advanceTimersByTime(2000));
    expect(second.result.current.active).toBe(false);
  });

  it("is not shown to an account that saw it on another device, and tells the account when it is", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <SeenToursProvider initial={{ t: 1 }}>{children}</SeenToursProvider>;
    const old = renderHook(() => useTour({ id: "t", steps }), { wrapper });
    const fresh = renderHook(() => useTour({ id: "new", steps }), { wrapper });
    act(() => vi.advanceTimersByTime(2000));
    expect(old.result.current.active).toBe(false);
    expect(fresh.result.current.active).toBe(true);
    expect(adminSend).toHaveBeenCalledExactlyOnceWith("POST", "tours/", { tour: "new", version: 1 });
  });

  it("skipping also counts as seen", () => {
    const { result } = render();
    act(() => vi.advanceTimersByTime(600));
    act(() => result.current.skip());
    expect(result.current.active).toBe(false);
    expect(hasSeenTour("t")).toBe(true);
  });

  it("does not start when the user has already seen it", () => {
    markTourSeen("t");
    const { result } = render();
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.active).toBe(false);
  });

  it("can be replayed on demand even after it was seen", () => {
    markTourSeen("t");
    const { result } = render();
    act(() => result.current.start());
    expect(result.current.active).toBe(true);
    expect(result.current.index).toBe(0);
  });

  it("only includes steps whose element is on the page", () => {
    document.body.innerHTML = "";
    mountTargets("one", "three");
    const { result } = render();
    act(() => vi.advanceTimersByTime(600));
    expect(result.current.total).toBe(2);
    act(() => result.current.next());
    expect(result.current.step?.title).toBe("سوم");
  });

  it("does not open (and stays unseen) when no target exists", () => {
    document.body.innerHTML = "";
    const { result } = render();
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.active).toBe(false);
    expect(hasSeenTour("t")).toBe(false);
  });

  it("shows a new version to users who saw the old one", () => {
    markTourSeen("t", 1);
    const { result } = render({ version: 2 });
    act(() => vi.advanceTimersByTime(600));
    expect(result.current.active).toBe(true);
  });
});
