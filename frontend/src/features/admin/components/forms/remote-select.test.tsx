import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RemoteSelect } from "./remote-select";

const { adminList, adminGet } = vi.hoisted(() => ({ adminList: vi.fn(), adminGet: vi.fn() }));
vi.mock("@/features/admin/lib/api", async (original) => ({ ...(await original<object>()), adminList, adminGet }));

const source = { path: "catalog/brands/", labelKey: "name" };
const page = (count: number, ...names: string[]) => ({ ok: true, data: { count, results: names.map((name, index) => ({ id: index + 1, name })) } });

describe("RemoteSelect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("shows the name of a saved value that is not on the loaded page, never its id", async () => {
    adminList.mockResolvedValue(page(5200, "الف", "ب"));
    adminGet.mockResolvedValue({ ok: true, data: { id: 45, name: "المیرا" } });
    render(<RemoteSelect label="برند" source={source} value="45" onChange={vi.fn()} />);
    expect(screen.queryByText("45")).toBeNull();
    expect(await screen.findByText("المیرا")).toBeInTheDocument();
    expect(adminGet).toHaveBeenCalledWith("catalog/brands/45/");
    expect(screen.queryByText("45")).toBeNull();
  });

  it("loads every page of a normal list, so no brand is missing", async () => {
    adminList.mockImplementation((url: string) => Promise.resolve(url.includes("page=2")
      ? { ok: true, data: { count: 102, results: [{ id: 101, name: "صد و یک", english_name: "Last" }] } }
      : page(102, "الف", "ب")));
    render(<RemoteSelect label="برند" source={{ ...source, detailKey: "english_name" }} value="1" onChange={vi.fn()} />);
    await screen.findByText("الف");
    fireEvent.click(screen.getByRole("combobox"));
    expect(screen.getByRole("option", { name: /صد و یک/ })).toHaveTextContent("Last");
    expect(adminList).toHaveBeenCalledTimes(2);
  });

  it("searches on the server when the list is too long to load whole", async () => {
    adminList.mockResolvedValue(page(5200, "الف", "ب"));
    render(<RemoteSelect label="برند" source={source} value="1" onChange={vi.fn()} />);
    await screen.findByText("الف");
    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bosch" } });
    await waitFor(() => expect(String(adminList.mock.lastCall?.[0])).toContain("search=bosch"));
  });

  it("needs no extra request when the whole list is loaded", async () => {
    adminList.mockResolvedValue(page(2, "الف", "ب"));
    render(<RemoteSelect label="برند" source={source} value="2" onChange={vi.fn()} />);
    expect(await screen.findByText("ب")).toBeInTheDocument();
    expect(adminGet).not.toHaveBeenCalled();
    expect(adminList).toHaveBeenCalledTimes(1);
  });
});
