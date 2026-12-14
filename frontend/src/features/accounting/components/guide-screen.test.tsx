import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GuideScreen } from "@/features/accounting/components/guide-screen";
import { flows, glossary } from "@/features/accounting/lib/guide-content";

describe("GuideScreen", () => {
  it("lists every workflow and glossary term", () => {
    render(<GuideScreen />);
    for (const flow of flows) expect(screen.getByText(flow.title)).toBeInTheDocument();
    for (const item of glossary) expect(screen.getByText(item.term)).toBeInTheDocument();
  });
});
