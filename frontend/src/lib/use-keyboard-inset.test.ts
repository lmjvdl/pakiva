import { describe, expect, it } from "vitest";

import { keyboardSheetStyle } from "./use-keyboard-inset";

describe("keyboardSheetStyle", () => {
  it("leaves the sheet alone while the keyboard is closed", () => {
    expect(keyboardSheetStyle(0)).toBeUndefined();
  });
  it("lifts the sheet by the keyboard height and caps its height", () => {
    expect(keyboardSheetStyle(300)).toEqual({ bottom: 300, maxHeight: "calc(100dvh - 300px - 1rem)" });
  });
});
