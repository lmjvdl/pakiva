import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RichTextEditor } from "@/components/rich-text/rich-text-editor";

describe("RichTextEditor", () => {
  it("renders the formatting toolbar and the initial content", async () => {
    render(<RichTextEditor value="<h2>معرفی</h2><p>متن</p>" onChange={vi.fn()} />);
    expect(await screen.findByRole("toolbar", { name: "قالب‌بندی متن" })).toBeInTheDocument();
    expect(await screen.findByText("معرفی")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "پررنگ" })).toBeInTheDocument();
  });
});
