import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SurveyDetail } from "@/features/surveys/schemas";
import { SurveyForm } from "./survey-form";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => vi.unstubAllGlobals());

const survey: SurveyDetail = {
  id: 1, title: "t", slug: "t", description: "", starts_at: null, ends_at: null, show_results: true, state: "open", responses_total: 0,
  questions: [{ id: 7, text: "کدام را می‌خرید؟", kind: "single", is_required: true, options: [{ id: 70, text: "یخچال" }, { id: 71, text: "جاروبرقی" }] }],
};

describe("SurveyForm", () => {
  it("shows the required error and does not call the API when unanswered", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<SurveyForm survey={survey} onSubmitted={() => undefined} />);
    await userEvent.click(screen.getByRole("button", { name: "ثبت پاسخ‌ها" }));
    expect(await screen.findByText("پاسخ به این سؤال الزامی است.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("submits the chosen option and passes revealed results on", async () => {
    const results = { responses_total: 1, questions: [] };
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, message: "سپاس", data: { results }, errors: null }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const onSubmitted = vi.fn();
    render(<SurveyForm survey={survey} onSubmitted={onSubmitted} />);
    await userEvent.click(screen.getByRole("radio", { name: "جاروبرقی" }));
    await userEvent.click(screen.getByRole("button", { name: "ثبت پاسخ‌ها" }));
    await waitFor(() => expect(onSubmitted).toHaveBeenCalledWith(results));
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ answers: [{ question: 7, options: [71] }] });
  });
});
