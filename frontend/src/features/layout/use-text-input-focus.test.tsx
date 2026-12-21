import { act, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { isTextEntry, useTextInputFocus } from "./use-text-input-focus";

describe("useTextInputFocus", () => {
  it("is true while a text input is focused and false after blur", () => {
    render(<><input aria-label="mobile" /><input type="checkbox" aria-label="agree" /></>);
    const { result } = renderHook(() => useTextInputFocus());
    act(() => screen.getByLabelText("mobile").focus());
    expect(result.current).toBe(true);
    act(() => screen.getByLabelText("agree").focus());
    expect(result.current).toBe(false);
  });

  it("ignores non-text controls", () => {
    expect(isTextEntry(document.createElement("button"))).toBe(false);
    expect(isTextEntry(document.createElement("textarea"))).toBe(true);
  });
});
