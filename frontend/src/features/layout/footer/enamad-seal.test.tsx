import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ENAMAD_FALLBACK_IMAGE, EnamadSeal } from "./enamad-seal";

const badge = { href: "https://trustseal.enamad.ir/?id=1&Code=abc", image: "https://trustseal.enamad.ir/logo.aspx?id=1&Code=abc" };

describe("EnamadSeal", () => {
  it("shows the official image and links to the verification page", () => {
    render(<EnamadSeal badge={badge} />);
    expect(screen.getByRole("img")).toHaveAttribute("src", badge.image);
    expect(screen.getByRole("link")).toHaveAttribute("href", badge.href);
  });
  it("falls back to the bundled image when the official one fails to load", () => {
    render(<EnamadSeal badge={badge} />);
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByRole("img")).toHaveAttribute("src", ENAMAD_FALLBACK_IMAGE);
  });
  it("falls back when the official image loads empty", () => {
    render(<EnamadSeal badge={badge} />);
    fireEvent.load(screen.getByRole("img"));
    expect(screen.getByRole("img")).toHaveAttribute("src", ENAMAD_FALLBACK_IMAGE);
  });
});
