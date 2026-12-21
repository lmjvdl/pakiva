import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RealtimeProvider, useRealtime } from "./context";

const { fetchInitialCounts, fetchRealtimeTicket, realtimeSocketUrl } = vi.hoisted(() => ({
  fetchInitialCounts: vi.fn(),
  fetchRealtimeTicket: vi.fn(),
  realtimeSocketUrl: vi.fn(() => "ws://test/ws/admin/events/?ticket=t"),
}));
vi.mock("./socket", () => ({ fetchInitialCounts, fetchRealtimeTicket, realtimeSocketUrl }));

const playEventSound = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: () => "/admin" }));
vi.mock("./sound", () => ({ playEventSound }));

class FakeSocket {
  static instances: FakeSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  close = vi.fn();
  constructor() {
    FakeSocket.instances.push(this);
  }
  emit(data: unknown) {
    this.onmessage?.({ data: JSON.stringify(data) });
  }
}

function Probe() {
  const { counts, events } = useRealtime();
  return (
    <div>
      <span data-testid="orders">{counts.orders_to_process}</span>
      <span data-testid="events">{events.length}</span>
    </div>
  );
}

describe("RealtimeProvider", () => {
  afterEach(() => {
    FakeSocket.instances = [];
    vi.restoreAllMocks();
    delete (window as unknown as { WebSocket?: unknown }).WebSocket;
  });

  it("seeds counts from the initial snapshot and bumps them when a matching event arrives", async () => {
    fetchInitialCounts.mockResolvedValue({ orders_to_process: 5 });
    fetchRealtimeTicket.mockResolvedValue("ticket-1");
    (window as unknown as { WebSocket: typeof WebSocket }).WebSocket = FakeSocket as unknown as typeof WebSocket;

    render(
      <RealtimeProvider>
        <Probe />
      </RealtimeProvider>,
    );

    await screen.findByText("5");

    const [socket] = FakeSocket.instances;
    if (!socket) throw new Error("socket was not created");
    await act(async () => {
      socket.emit({ key: "orders_to_process", title: "سفارش جدید", message: "سفارش جدید رسید", url: "/admin/orders", sound: "order" });
    });

    expect(await screen.findByText("6")).toBeInTheDocument();
    expect(screen.getByTestId("events").textContent).toBe("1");
    expect(playEventSound).toHaveBeenCalledWith("order");
  });

  it("toasts a non-counter event without touching any sidebar counter", async () => {
    fetchInitialCounts.mockResolvedValue(null);
    fetchRealtimeTicket.mockResolvedValue("ticket-1");
    (window as unknown as { WebSocket: typeof WebSocket }).WebSocket = FakeSocket as unknown as typeof WebSocket;

    render(
      <RealtimeProvider>
        <Probe />
      </RealtimeProvider>,
    );
    await Promise.resolve();

    const [socket] = FakeSocket.instances;
    if (!socket) throw new Error("socket was not created");
    await act(async () => {
      socket.emit({ key: "not-a-real-key", title: "x", message: "x", url: "/x", sound: "order" });
    });

    expect(screen.getByTestId("events").textContent).toBe("1");
    expect(screen.getByTestId("orders").textContent).toBe("0");
  });
});
