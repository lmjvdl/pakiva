import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { AdminLoginForm } from "./admin-login-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => vi.unstubAllGlobals());

it("submits the admin login with Enter from the password field", async () => {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () => new Response(JSON.stringify({ success: true, message: "ok", data: { user: {} }, errors: null }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  render(<AdminLoginForm />);
  expect(screen.getByLabelText("نام کاربری")).toHaveFocus();
  await userEvent.type(screen.getByLabelText("نام کاربری"), "javad");
  await userEvent.type(screen.getByLabelText("رمز عبور"), "secret{Enter}");
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/admin-session/login");
});

it("writes both fields from the left and can show the password", async () => {
  render(<AdminLoginForm />);
  for (const label of ["نام کاربری", "رمز عبور"]) {
    expect(screen.getByLabelText(label)).toHaveAttribute("dir", "ltr");
    expect(screen.getByLabelText(label)).toHaveClass("text-left");
  }
  await userEvent.click(screen.getByRole("button", { name: "نمایش رمز" }));
  expect(screen.getByLabelText("رمز عبور")).toHaveAttribute("type", "text");
});
