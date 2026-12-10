import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { RealtimeToast } from "./realtime-toast";

const dismiss = vi.fn();
const events = vi.hoisted(() => [{ id: "e1", key: "pending_reviews", title: "دیدگاه جدید", message: "دیدگاه جدید برای «یخچال»", url: "/admin/reviews", sound: "review" }]);
vi.mock("@/features/admin/lib/realtime/context", () => ({ useRealtime: () => ({ counts: {}, events, dismiss }) }));

it("renders nothing with an empty event queue", () => {
  events.length = 0;
  render(<RealtimeToast />);
  expect(screen.queryByRole("status")).toBeNull();
});

it("shows a queued event and dismisses it on close", async () => {
  events.push({ id: "e1", key: "pending_reviews", title: "دیدگاه جدید", message: "دیدگاه جدید برای «یخچال»", url: "/admin/reviews", sound: "review" });
  render(<RealtimeToast />);
  expect(screen.getByText("دیدگاه جدید")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "بستن" }));
  expect(dismiss).toHaveBeenCalledWith("e1");
});
