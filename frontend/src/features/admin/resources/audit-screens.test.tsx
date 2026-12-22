import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuditLogScreen } from "./audit-screens";

const adminList = vi.fn();
vi.mock("next/navigation", () => import("@/test/search-params"));
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
}));

const rows = [
  { id: 1, created_at: "2026-12-06T10:00:00Z", user: 1, user_label: "root", method: "DELETE", path: "/api/admin/catalog/products/9/", status_code: 204, ip: "1.2.3.4", user_agent: "" },
  { id: 2, created_at: "2026-12-06T10:01:00Z", user: null, user_label: "", method: "POST", path: "/api/admin/auth/login/", status_code: 401, ip: "5.6.7.8", user_agent: "" },
];

describe("AuditLogScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminList.mockResolvedValue({ ok: true, data: { count: 2, results: rows } });
  });

  it("shows who did what and whether it succeeded, without an add button", async () => {
    render(<AuditLogScreen />);
    expect(await screen.findByText("root")).toBeInTheDocument();
    expect(screen.getByText("حذف")).toBeInTheDocument();
    expect(screen.getByText("/api/admin/auth/login/")).toBeInTheDocument();
    expect(screen.getByText("موفق")).toBeInTheDocument();
    expect(screen.getByText("ناموفق")).toBeInTheDocument();
    expect(adminList.mock.calls.at(0)?.[0]).toContain("audit/actions/");
    expect(screen.queryByText("افزودن")).not.toBeInTheDocument();
  });
});
