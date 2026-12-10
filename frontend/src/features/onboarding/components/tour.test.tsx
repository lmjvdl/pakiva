import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { hasSeenTour } from "@/features/onboarding/lib/tour-store";
import type { TourConfig } from "@/features/onboarding/lib/types";

import { useTour } from "../hooks/use-tour";
import { Tour, TourHelpButton } from "./tour";

const config: TourConfig = {
  id: "demo",
  steps: [
    { target: "first", title: "گام اول", body: "توضیح اول" },
    { target: "second", title: "گام دوم", body: "توضیح دوم" },
  ],
};

function Page({ ready = true }: { ready?: boolean }) {
  const tour = useTour({ ...config, ready });
  return (
    <div>
      <TourHelpButton tour={tour} />
      <button data-tour="first">الف</button>
      <button data-tour="second">ب</button>
      <Tour tour={tour} />
    </div>
  );
}

describe("Tour", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows the first step automatically with its progress", () => {
    render(<Page />);
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("dialog", { name: "گام اول" })).toBeInTheDocument();
    expect(screen.getByText("توضیح اول")).toBeInTheDocument();
    expect(screen.getByText("۱ از ۲")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "قبلی" })).not.toBeInTheDocument();
  });

  it("goes forward and back, and the last step says it is done", () => {
    render(<Page />);
    act(() => vi.advanceTimersByTime(600));
    fireEvent.click(screen.getByRole("button", { name: "بعدی" }));
    expect(screen.getByRole("dialog", { name: "گام دوم" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "قبلی" }));
    expect(screen.getByRole("dialog", { name: "گام اول" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "بعدی" }));
    fireEvent.click(screen.getByRole("button", { name: "متوجه شدم" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(hasSeenTour("demo")).toBe(true);
  });

  it("can be skipped, and Escape skips too", () => {
    const { unmount } = render(<Page />);
    act(() => vi.advanceTimersByTime(600));
    fireEvent.click(screen.getByRole("button", { name: "رد کردن آموزش" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(hasSeenTour("demo")).toBe(true);
    unmount();

    window.localStorage.clear();
    render(<Page />);
    act(() => vi.advanceTimersByTime(600));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is not shown again on the next visit, but the help button replays it", () => {
    const first = render(<Page />);
    act(() => vi.advanceTimersByTime(600));
    fireEvent.click(screen.getByRole("button", { name: "رد کردن آموزش" }));
    first.unmount();

    render(<Page />);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "راهنمای این صفحه" }));
    expect(screen.getByRole("dialog", { name: "گام اول" })).toBeInTheDocument();
  });
});
