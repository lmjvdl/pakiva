import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProfileMenu } from "./profile-menu";

describe("ProfileMenu", () => {
  it("links to every account section", () => {
    render(<ProfileMenu />);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/orders", "/profile/addresses", "/returns", "/tickets", "/feedback"]);
  });
});
