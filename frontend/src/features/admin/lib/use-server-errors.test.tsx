import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ApiResult } from "@/lib/api/envelope";
import { useServerErrors } from "./use-server-errors";

const failure = (errors: unknown): ApiResult<unknown> => ({ ok: false, message: "x", errors, status: 400 });

describe("useServerErrors", () => {
  it("exposes per-input and general errors, then clears one input", () => {
    const { result } = renderHook(() => useServerErrors(["status", "tracking_code"]));
    act(() => result.current.capture(failure({ tracking_code: ["نامعتبر"], detail: "رد شد" })));
    expect(result.current.of("tracking_code")).toBe("نامعتبر");
    expect(result.current.general).toBe("رد شد");
    act(() => result.current.clear("tracking_code"));
    expect(result.current.of("tracking_code")).toBeUndefined();
  });
  it("resets after a successful result", () => {
    const { result } = renderHook(() => useServerErrors(["status"]));
    act(() => result.current.capture(failure({ status: ["بد"] })));
    act(() => result.current.capture({ ok: true, message: "", data: {} }));
    expect(result.current.of("status")).toBeUndefined();
  });
});
