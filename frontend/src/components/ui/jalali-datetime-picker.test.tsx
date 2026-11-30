import { render, screen } from "@testing-library/react";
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

describe("JalaliDateTimePicker", () => {
  it("shows a Gregorian value as a Jalali date", () => {
    render(<Harness initial="2025-03-21T14:30" />);
    expect(screen.getByLabelText("سال")).toHaveValue("1404");
    expect(screen.getByLabelText("ماه")).toHaveValue("1");
    expect(screen.getByLabelText("روز")).toHaveValue("1");
    expect(screen.getByLabelText("ساعت")).toHaveValue("14");
    expect(screen.getByLabelText("دقیقه")).toHaveValue("30");
  });

  it("writes the Gregorian equivalent when a Jalali part changes", async () => {
    render(<Harness initial="2025-03-21T14:30" />);
    await userEvent.selectOptions(screen.getByLabelText("ماه"), "2");
    expect(screen.getByTestId("raw")).toHaveTextContent("2025-04-21T14:30");
  });

  it("clamps the day when switching to a shorter month", async () => {
    render(<Harness initial="2025-10-22T00:00" />);
    expect(screen.getByLabelText("ماه")).toHaveValue("7");
    expect(screen.getByLabelText("روز")).toHaveValue("30");
    await userEvent.selectOptions(screen.getByLabelText("ماه"), "12");
    expect(screen.getByLabelText("روز")).toHaveValue("29");
  });

  it("starts empty and can be cleared", async () => {
    render(<Harness />);
    expect(screen.getByLabelText("سال")).toHaveValue("");
    await userEvent.selectOptions(screen.getByLabelText("ماه"), "3");
    expect(screen.getByTestId("raw").textContent).not.toBe("");
    await userEvent.click(screen.getByRole("button", { name: "پاک کردن تاریخ" }));
    expect(screen.getByTestId("raw").textContent).toBe("");
  });
});
