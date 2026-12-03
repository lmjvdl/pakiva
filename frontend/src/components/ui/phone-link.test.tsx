import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PhoneLink } from "./phone-link";

describe("PhoneLink", () => {
  it("renders a left-to-right tel link with Persian digits", () => {
    render(<PhoneLink phone="09103922523" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "tel:09103922523");
    expect(link).toHaveAttribute("dir", "ltr");
    expect(link).toHaveTextContent("۰۹۱۰۳۹۲۲۵۲۳");
  });
});
