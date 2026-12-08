import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "./login-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const envelope = (data: unknown) => new Response(JSON.stringify({ success: true, message: "ok", data, errors: null }), { status: 200 });

function mockFetch(fakeCode?: string) {
  const fetchMock = vi.fn(async (url: string) => envelope(String(url).includes("/otp/request/") ? (fakeCode ? { fake_code: fakeCode } : null) : String(url).includes("/session/verify") ? { user: { id: 1, mobile: "09123456789", first_name: "", last_name: "", email: "", is_superuser: false } } : null));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("LoginForm keyboard support", () => {
  it("focuses the mobile field and submits it with Enter", async () => {
    const fetchMock = mockFetch();
    render(<LoginForm next="/profile" />);
    const mobile = screen.getByLabelText("شماره موبایل");
    expect(mobile).toHaveFocus();
    await userEvent.type(mobile, "09123456789{Enter}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/accounts/otp/request/");
  });

  it("moves to the code step, focuses it, and submits it with Enter", async () => {
    const fetchMock = mockFetch();
    render(<LoginForm next="/profile" />);
    await userEvent.type(screen.getByLabelText("شماره موبایل"), "09123456789{Enter}");
    const code = await screen.findByLabelText("1");
    expect(code).toHaveFocus();
    await userEvent.keyboard("12345{Enter}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/session/verify");
  });

  it("in fake mode pre-fills the test code so one Enter completes the login", async () => {
    const fetchMock = mockFetch("12345");
    render(<LoginForm next="/profile" />);
    await userEvent.type(screen.getByLabelText("شماره موبایل"), "09123456789{Enter}");
    const code = await screen.findByLabelText("1");
    expect(code).toHaveValue("1");
    expect(screen.getByLabelText("5")).toHaveValue("5");
    expect(screen.getByRole("note")).toHaveTextContent("12345");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/session/verify");
  });

  it("never fails silently when the server is unreachable", async () => {
    const { toast } = await import("sonner");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    render(<LoginForm next="/profile" />);
    await userEvent.type(screen.getByLabelText("شماره موبایل"), "09123456789{Enter}");
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByLabelText("شماره موبایل")).toBeInTheDocument();
  });
});
