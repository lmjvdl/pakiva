import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { DataTable } from "./data-table";

const columns = [{ key: "name", label: "نام" }, { key: "city", label: "شهر" }];
const rows = [{ id: 1, name: "علی", city: "تهران" }];

function setDesktop(matches: boolean) {
  window.matchMedia = ((query: string) => ({ matches, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
}

afterEach(() => setDesktop(true));

it("renders a table on wide screens and activates rows", async () => {
  setDesktop(true);
  const onRowClick = vi.fn();
  render(<DataTable columns={columns} rows={rows} onRowClick={onRowClick} />);
  expect(screen.getByRole("columnheader", { name: "شهر" })).toBeInTheDocument();
  await userEvent.click(screen.getByText("علی"));
  expect(onRowClick).toHaveBeenCalledWith(rows[0]);
});

it("renders stacked cards on narrow screens", () => {
  setDesktop(false);
  render(<DataTable columns={columns} rows={rows} />);
  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.getByText("شهر")).toBeInTheDocument();
  expect(screen.getByText("تهران")).toBeInTheDocument();
});

it("shows the empty state", () => {
  render(<DataTable columns={columns} rows={[]} empty="چیزی نیست" />);
  expect(screen.getByText("چیزی نیست")).toBeInTheDocument();
});

it("falls back to cards when the container cannot fit every column", () => {
  setDesktop(true);
  const original = window.ResizeObserver;
  window.ResizeObserver = class { constructor(private cb: ResizeObserverCallback) {} observe() { this.cb([{ contentRect: { width: 200 } } as ResizeObserverEntry], this as unknown as ResizeObserver); } disconnect() {} unobserve() {} } as unknown as typeof ResizeObserver;
  render(<DataTable columns={columns} rows={rows} />);
  expect(screen.queryByRole("table")).toBeNull();
  window.ResizeObserver = original;
});

it("greys out muted rows in the table and on the cards", () => {
  const list = [...rows, { id: 2, name: "رضا", city: "یزد" }];
  const table = render(<DataTable columns={columns} rows={list} isMuted={(row) => row.id === 2} />);
  expect(screen.getByText("رضا").closest("tr")).toHaveClass("bg-fg-muted/15");
  expect(screen.getByText("علی").closest("tr")).not.toHaveClass("bg-fg-muted/15");
  table.unmount();
  setDesktop(false);
  render(<DataTable columns={columns} rows={list} isMuted={(row) => row.id === 2} />);
  expect(screen.getByText("رضا").closest("li")).toHaveClass("bg-fg-muted/15");
  expect(screen.getByText("علی").closest("li")).toHaveClass("bg-surface-raised");
});
