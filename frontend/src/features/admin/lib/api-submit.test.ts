import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const requestJson = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", async (original) => ({ ...(await original<object>()), requestJson }));

import { adminSubmit } from "./api";

describe("adminSubmit", () => {
  beforeEach(() => vi.clearAllMocks());

  it("toasts a success message", async () => {
    requestJson.mockResolvedValue({ ok: true, data: {}, message: "ذخیره شد" });
    await adminSubmit("PATCH", "x/");
    expect(toast.success).toHaveBeenCalledWith("ذخیره شد");
  });

  it("does not toast a failure whose errors are shown under the fields", async () => {
    requestJson.mockResolvedValue({ ok: false, message: "خطا", errors: { sku: ["تکراری است"] } });
    await adminSubmit("POST", "x/");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("toasts a failure that has nothing to show inline", async () => {
    requestJson.mockResolvedValue({ ok: false, message: "دسترسی ندارید", errors: null });
    await adminSubmit("POST", "x/");
    expect(toast.error).toHaveBeenCalledWith("دسترسی ندارید");
  });
});
