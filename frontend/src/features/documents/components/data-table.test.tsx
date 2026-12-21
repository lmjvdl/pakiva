import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable, type Column } from "@/features/documents/components/data-table";
import { PaperContext } from "@/features/documents/components/paper-context";
import { findPaper, paperGeometry } from "@/features/documents/lib/paper";

interface Row {
  title: string;
  amount: number;
}
const rows: Row[] = [{ title: "گوشی", amount: 1000 }, { title: "قاب", amount: 20 }];
const columns: Column<Row>[] = [
  { header: "ردیف", cell: (_, index) => String(index + 1), tableOnly: true, compact: true },
  { header: "شرح", cell: (row) => row.title, primary: true },
  { header: "مبلغ", cell: (row) => String(row.amount), compact: true },
  { header: "امضا", cell: () => null, blank: true },
];

function renderOn(paper: string) {
  return render(
    <PaperContext.Provider value={paperGeometry(findPaper(paper), "portrait")}>
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.title} footer={(stacked) => (stacked ? <p>جمع (کارت)</p> : <tr><td colSpan={4}>جمع (جدول)</td></tr>)} />
    </PaperContext.Provider>,
  );
}

describe("DataTable", () => {
  it("is a real table on wide paper", () => {
    renderOn("a4");
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["ردیف", "شرح", "مبلغ", "امضا"]);
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    expect(screen.getByText("جمع (جدول)")).toBeInTheDocument();
  });

  it("becomes stacked cards on narrow paper, dropping table-only columns and keeping blanks as ruled lines", () => {
    renderOn("receipt58");
    expect(screen.queryByRole("table")).toBeNull();
    const cards = screen.getAllByRole("listitem");
    expect(cards).toHaveLength(2);
    expect(within(cards[0] as HTMLElement).getByText("گوشی")).toBeInTheDocument();
    expect(within(cards[0] as HTMLElement).queryByText("ردیف")).toBeNull();
    expect(within(cards[0] as HTMLElement).getByText("مبلغ")).toBeInTheDocument();
    expect(within(cards[0] as HTMLElement).getByText("امضا")).toBeInTheDocument();
    expect(screen.getByText("جمع (کارت)")).toBeInTheDocument();
  });
});
