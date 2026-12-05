import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { JalaliDateTimePicker } from "./jalali-datetime-picker";

function Harness({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <JalaliDateTimePicker value={value} onChange={setValue} />
      <output data-testid="raw">{value}</output>
    </>
  );
}

const trigger = () => screen.getByRole("button", { name: /۱۴۰۴|انتخاب تاریخ/ });

describe("JalaliDateTimePicker", () => {
  it("shows a Gregorian value as a readable Jalali date and time", () => {
    render(<Harness initial="2025-03-21T14:30" />);
    expect(trigger()).toHaveTextContent("جمعه ۱ فروردین ۱۴۰۴ — ۱۴:۳۰");
  });

  it("writes the Gregorian equivalent when a day is picked", async () => {
    render(<Harness initial="2025-03-21T14:30" />);
    await userEvent.click(trigger());
    await userEvent.click(within(screen.getByRole("grid")).getByRole("gridcell", { name: / ۵ فروردین$/ }));
    expect(screen.getByTestId("raw")).toHaveTextContent("2025-03-25T14:30");
  });

  it("changes month with the navigation arrows", async () => {
    render(<Harness initial="2025-03-21T14:30" />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole("button", { name: "ماه بعد" }));
    await userEvent.click(screen.getByRole("gridcell", { name: / ۱ اردیبهشت$/ }));
    expect(screen.getByTestId("raw")).toHaveTextContent("2025-04-21T14:30");
  });

  it("steps the hour with wrap-around", async () => {
    render(<Harness initial="2025-03-21T23:30" />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole("button", { name: "ساعت +" }));
    expect(screen.getByTestId("raw")).toHaveTextContent("2025-03-21T00:30");
  });

  it("starts empty, can pick today via a preset and be cleared", async () => {
    render(<Harness />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole("button", { name: "اکنون" }));
    expect(screen.getByTestId("raw").textContent).not.toBe("");
    await userEvent.click(screen.getByRole("button", { name: "پاک کردن تاریخ" }));
    expect(screen.getByTestId("raw").textContent).toBe("");
  });
});
