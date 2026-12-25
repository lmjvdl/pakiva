import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { KeepFocusedFieldVisible } from "./keep-focused-field-visible";

const scroll = vi.fn();

function focusField(viewportHeight: number, field: { bottom: number; height: number }) {
  vi.stubGlobal("visualViewport", Object.assign(new EventTarget(), { height: viewportHeight, offsetTop: 0 }));
  const { getByRole } = render(<><KeepFocusedFieldVisible /><textarea /></>);
  const input = getByRole("textbox");
  input.scrollIntoView = scroll;
  input.getBoundingClientRect = () => ({ ...new DOMRect(), ...field }) as DOMRect;
  input.focus();
  fireEvent.focusIn(input);
  vi.runAllTimers();
}

beforeEach(() => {
  vi.useFakeTimers();
  scroll.mockClear();
  vi.stubGlobal("innerHeight", 800);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("lifts a field that the open keyboard covers", () => {
  focusField(400, { bottom: 700, height: 48 });
  expect(scroll).toHaveBeenCalledOnce();
});

it("never moves the page without a keyboard, however far down the field reaches", () => {
  focusField(800, { bottom: 1600, height: 48 });
  expect(scroll).not.toHaveBeenCalled();
});

it("leaves an editor taller than the visible area alone", () => {
  focusField(400, { bottom: 1600, height: 1500 });
  expect(scroll).not.toHaveBeenCalled();
});
