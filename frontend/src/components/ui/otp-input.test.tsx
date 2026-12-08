import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { OtpInput } from "./otp-input";

function Harness() {
  const [value, setValue] = useState("");
  return (
    <>
      <span id="l">code</span>
      <OtpInput length={5} value={value} onChange={setValue} labelledBy="l" autoFocus />
      <output>{value}</output>
    </>
  );
}

describe("OtpInput", () => {
  it("renders one box per digit and advances while typing", async () => {
    render(<Harness />);
    expect(screen.getAllByRole("textbox")).toHaveLength(5);
    await userEvent.keyboard("۱۲3");
    expect(screen.getByRole("status")).toHaveTextContent("123");
    expect(screen.getByLabelText("4")).toHaveFocus();
  });

  it("fills every box on paste and goes back on Backspace", async () => {
    render(<Harness />);
    await userEvent.paste("12345");
    expect(screen.getByRole("status")).toHaveTextContent("12345");
    await userEvent.click(screen.getByLabelText("3"));
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(screen.getByLabelText("3")).toHaveValue("");
    expect(screen.getByLabelText("2")).toHaveValue("");
    expect(screen.getByLabelText("2")).toHaveFocus();
    expect(screen.getByLabelText("4")).toHaveValue("4");
  });
});
