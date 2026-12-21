import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipHost } from "./tooltip-host";

const setup = () =>
  render(
    <TooltipHost>
      <div data-actions>
        <button type="button" aria-label="ویرایش" />
        <button type="button">حذف</button>
        <span data-tooltip="راهنما">?</span>
      </div>
      <button type="button" aria-label="خارج از عملیات" />
    </TooltipHost>,
  );

describe("TooltipHost", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("names an action button after a short hover delay", () => {
    setup();
    fireEvent.pointerOver(screen.getByRole("button", { name: "ویرایش" }), { pointerType: "mouse" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.getByRole("tooltip")).toHaveTextContent("ویرایش");
  });

  it("uses the visible text when a button has no aria-label, and data-tooltip anywhere", () => {
    setup();
    fireEvent.pointerOver(screen.getByRole("button", { name: "حذف" }), { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.getByRole("tooltip")).toHaveTextContent("حذف");
    fireEvent.pointerOut(screen.getByRole("button", { name: "حذف" }));
    fireEvent.pointerOver(screen.getByText("?"), { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.getByRole("tooltip")).toHaveTextContent("راهنما");
  });

  it("ignores buttons outside action containers and touch input", () => {
    setup();
    fireEvent.pointerOver(screen.getByRole("button", { name: "خارج از عملیات" }), { pointerType: "mouse" });
    fireEvent.pointerOver(screen.getByRole("button", { name: "ویرایش" }), { pointerType: "touch" });
    act(() => void vi.advanceTimersByTime(300));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("hides on leave, on press and on Escape", () => {
    setup();
    const button = screen.getByRole("button", { name: "ویرایش" });
    fireEvent.pointerOver(button, { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(200));
    fireEvent.pointerOut(button);
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.pointerOver(button, { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(200));
    fireEvent.pointerDown(button);
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.pointerOver(button, { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(200));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("shows immediately on keyboard focus", async () => {
    setup();
    await userEvent.tab();
    expect(screen.getByRole("tooltip")).toHaveTextContent("ویرایش");
  });
});
