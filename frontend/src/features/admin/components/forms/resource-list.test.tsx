import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ListLink } from "@/features/admin/components/ui/list-link";
import { useListParam } from "@/features/admin/lib/list-url";

import { ResourceList } from "./resource-list";

vi.mock("next/navigation", () => import("@/test/search-params"));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
const adminList = vi.fn();
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
}));
const notify = vi.fn();
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: (result: unknown) => notify(result) }));

const columns = [{ key: "title", label: "عنوان" }];
const lastUrl = () => String(adminList.mock.calls.at(-1)?.[0]);

function Screen() {
  const [brand, setBrand] = useListParam("brand");
  return <ResourceList endpoint="products/" columns={columns} searchable params={{ brand: brand || undefined }} filters={<button type="button" onClick={() => setBrand("3")}>brand</button>} />;
}

describe("ResourceList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    window.history.replaceState(null, "", "/admin/products");
    adminList.mockResolvedValue({ ok: true, data: { count: 200, results: [{ id: 1, title: "A" }] } });
  });

  it("keeps the page in the URL and reopens on it after leaving the list", async () => {
    const { unmount } = render(<Screen />);
    fireEvent.click((await screen.findAllByRole("button", { name: "۱۰" }))[0]!);
    await waitFor(() => expect(lastUrl()).toContain("page=10"));
    expect(window.location.search).toBe("?page=10");
    unmount();
    adminList.mockClear();
    render(<Screen />);
    await waitFor(() => expect(lastUrl()).toContain("page=10"));
    expect(adminList).toHaveBeenCalledTimes(1);
  });

  it("goes back to the first page when a filter or the search changes", async () => {
    window.history.replaceState(null, "", "/admin/products?page=4");
    render(<Screen />);
    fireEvent.click(await screen.findByRole("button", { name: "brand" }));
    expect(window.location.search).toBe("?brand=3");
    window.history.replaceState(null, "", "/admin/products?brand=3&page=2");
    fireEvent.change(screen.getByLabelText("جستجو"), { target: { value: "ab" } });
    expect(screen.getByLabelText("جستجو")).toHaveValue("ab");
    expect(window.location.search).toBe("?brand=3&search=ab");
    await waitFor(() => expect(lastUrl()).toContain("search=ab"));
  });

  it("gives back links the page and filters the list was left with", async () => {
    window.history.replaceState(null, "", "/admin/products?brand=3&page=4");
    const { unmount } = render(<Screen />);
    await waitFor(() => expect(adminList).toHaveBeenCalled());
    unmount();
    render(<ListLink href="/admin/products">back</ListLink>);
    expect(screen.getByRole("link", { name: "back" })).toHaveAttribute("href", "/admin/products?brand=3&page=4");
  });

  it("steps back quietly when the page no longer exists", async () => {
    window.history.replaceState(null, "", "/admin/products?page=4");
    adminList.mockResolvedValueOnce({ ok: false, message: "x", errors: null, status: 404 });
    render(<Screen />);
    await waitFor(() => expect(window.location.search).toBe("?page=3"));
    await waitFor(() => expect(lastUrl()).toContain("page=3"));
    expect(notify).not.toHaveBeenCalled();
  });
});
