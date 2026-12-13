import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useWebOtp } from "./use-web-otp";

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, "OTPCredential");
});

describe("useWebOtp", () => {
  it("passes the code read from the SMS to the callback", async () => {
    const get = vi.fn().mockResolvedValue({ code: "12345" });
    vi.stubGlobal("navigator", { credentials: { get } });
    Object.defineProperty(window, "OTPCredential", { value: class {}, configurable: true });
    const onCode = vi.fn();
    renderHook(() => useWebOtp(onCode));
    await waitFor(() => expect(onCode).toHaveBeenCalledWith("12345"));
    expect(get.mock.calls[0]?.[0]).toMatchObject({ otp: { transport: ["sms"] } });
  });

  it("does nothing when the browser has no Web OTP support", () => {
    const get = vi.fn();
    vi.stubGlobal("navigator", { credentials: { get } });
    renderHook(() => useWebOtp(vi.fn()));
    expect(get).not.toHaveBeenCalled();
  });
});
