import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BuyerPhotoUpload } from "@/features/buyer-photos/components/buyer-photo-upload";
import type { PrivateState } from "@/features/community/lib/private-data";

let state: PrivateState<unknown> = { status: "loading" };
vi.mock("next/navigation", () => ({ usePathname: () => "/product/kettle" }));
vi.mock("@/features/community/lib/private-data", () => ({ usePrivateData: () => ({ state, reload: () => undefined }) }));

const ready = (overrides: Record<string, unknown>): PrivateState<unknown> => ({
  status: "ready",
  data: { submissions: [], remaining: 4, has_purchased: true, ...overrides },
});

describe("BuyerPhotoUpload", () => {
  beforeEach(() => {
    state = { status: "loading" };
  });

  it("asks guests to sign in", () => {
    state = { status: "guest" };
    render(<BuyerPhotoUpload slug="kettle" />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/login?next=%2Fproduct%2Fkettle");
  });

  it("offers the upload to buyers with quota left", () => {
    state = ready({});
    render(<BuyerPhotoUpload slug="kettle" />);
    expect(screen.getByRole("button", { name: /ارسال تصویر شما/ })).toBeTruthy();
  });

  it("hides the upload once the quota is used and for non-buyers", () => {
    state = ready({ remaining: 0 });
    const { rerender } = render(<BuyerPhotoUpload slug="kettle" />);
    expect(screen.queryByRole("button", { name: /ارسال تصویر شما/ })).toBeNull();
    state = ready({ has_purchased: false });
    rerender(<BuyerPhotoUpload slug="kettle" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
