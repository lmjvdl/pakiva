import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOptions } from "./use-options";

const adminList = vi.fn();
vi.mock("@/features/admin/lib/api", async (original) => ({ ...(await original<object>()), adminList: (url: string) => adminList(url) }));

describe("useOptions", () => {
  beforeEach(() => {
    adminList.mockReset();
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [{ id: 1, name: "اپل" }] } });
  });

  it("fetches once even though callers pass a new source object on every render", async () => {
    const { result, rerender } = renderHook(() => useOptions({ path: "catalog/brands/", labelKey: "name" }));
    await waitFor(() => expect(result.current).toEqual([{ value: "1", label: "اپل" }]));
    rerender();
    rerender();
    expect(adminList).toHaveBeenCalledTimes(1);
  });
});
