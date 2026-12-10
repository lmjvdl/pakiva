import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { NotifyMe } from "./notify-me";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
const requestJson = vi.fn();
vi.mock("@/lib/api/client", () => ({ requestJson: (options: unknown) => requestJson(options), notify: vi.fn() }));

describe("NotifyMe", () => {
  beforeEach(() => {
    push.mockReset();
    requestJson.mockReset();
  });

  it("asks for a back-in-stock alert on a sold-out product", async () => {
    requestJson.mockResolvedValue({ ok: true, message: "ok", data: { id: 1 } });
    render(<NotifyMe productId={5} inStock={false} />);
    fireEvent.click(screen.getByText(strings.notifyWhenInStock));
    await waitFor(() => expect(requestJson).toHaveBeenCalled());
    expect(requestJson.mock.calls[0]?.[0]).toMatchObject({ body: { product_id: 5, kind: "back_in_stock" } });
  });

  it("asks for a price-drop alert on an in-stock product and sends guests to login", async () => {
    requestJson.mockResolvedValue({ ok: false, message: "", errors: null, status: 401 });
    render(<NotifyMe productId={5} inStock />);
    fireEvent.click(screen.getByText(strings.notifyOnPriceDrop));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login"));
    expect(requestJson.mock.calls[0]?.[0]).toMatchObject({ body: { product_id: 5, kind: "price_drop" } });
  });
});
