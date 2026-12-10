import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { strings } from "@/lib/strings";

import { VpnNotice } from "./vpn-notice";

describe("VpnNotice", () => {
  beforeEach(() => sessionStorage.clear());

  it("is dismissed by the close button, which sits above the content", () => {
    render(<VpnNotice />);
    const close = screen.getByRole("button", { name: strings.vpnNoticeClose });
    expect(close).toHaveClass("z-10");
    fireEvent.click(close);
    expect(screen.queryByText(strings.vpnNoticeTitle)).not.toBeInTheDocument();
  });
});
