import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RealtimeProvider, useRealtime } from "./context";

const { fetchRealtimeTicket, playEventSound, route } = vi.hoisted(() => ({ fetchRealtimeTicket: vi.fn(), playEventSound: vi.fn(), route: { path: "/admin" } }));
vi.mock("./socket", () => ({ fetchRealtimeTicket, realtimeSocketUrl: () => "ws://test/" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.path }));
vi.mock("./sound", () => ({ playEventSound }));

class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 1;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  close = vi.fn();
  send = vi.fn();
  constructor() {
    FakeSocket.all.push(this);
  }
  emit(data: unknown) {
    act(() => this.onmessage?.({ data: JSON.stringify(data) }));
  }
}

const socket = (index = -1): FakeSocket => {
  const found = FakeSocket.all.at(index);
  if (!found) throw new Error("socket was not created");
  return found;
};
const snapshot = { type: "snapshot", online: 7, counts: { orders_to_process: 5, overdue_tickets: 1 }, notifications: { unread: 3, by_category: {} } };
const event = { type: "event", key: "orders_to_process", title: "سفارش جدید", message: "رسید", url: "/admin/orders", sound: "order" };

function Probe() {
  const { counts, events, online, notifications } = useRealtime();
  return <p data-testid="state">{JSON.stringify([counts.orders_to_process, events.length, online, notifications?.unread ?? null])}</p>;
}
const tree = () => <RealtimeProvider><Probe /></RealtimeProvider>;
const state = () => JSON.parse(screen.getByTestId("state").textContent ?? "") as unknown;
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });

describe("RealtimeProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    FakeSocket.all = [];
    route.path = "/admin";
    fetchRealtimeTicket.mockResolvedValue("t");
    vi.stubGlobal("WebSocket", FakeSocket);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("takes every live number from the snapshots and adds events in between", async () => {
    render(tree());
    await settle();
    expect(state()).toEqual([0, 0, null, null]);
    socket().emit(snapshot);
    expect(state()).toEqual([5, 0, 7, 3]);
    socket().emit(event);
    expect(state()).toEqual([6, 1, 7, 3]);
    expect(playEventSound).toHaveBeenCalledWith("order");
    socket().emit({ ...event, key: "service_error" });
    socket().emit({ type: "unknown" });
    expect(state()).toEqual([6, 2, 7, 3]);
  });

  it("asks for fresh numbers after a navigation instead of calling an API", async () => {
    const { rerender } = render(tree());
    await settle();
    route.path = "/admin/orders";
    rerender(tree());
    expect(socket().send).toHaveBeenCalledWith(JSON.stringify({ action: "refresh" }));
    expect(fetchRealtimeTicket).toHaveBeenCalledTimes(1);
  });

  it("waits longer after each failed connection, so tickets are not requested over and over", async () => {
    render(tree());
    await settle();
    for (const delay of [2_000, 4_000, 8_000]) {
      const before = FakeSocket.all.length;
      socket().onopen?.();
      socket().onclose?.();
      await act(async () => { await vi.advanceTimersByTimeAsync(delay - 1); });
      expect(FakeSocket.all).toHaveLength(before);
      await act(async () => { await vi.advanceTimersByTimeAsync(1); });
      expect(FakeSocket.all).toHaveLength(before + 1);
    }
  });

  it("starts over quickly when a long-lived connection drops, and stops when the panel closes", async () => {
    const { unmount } = render(tree());
    await settle();
    socket().onopen?.();
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(fetchRealtimeTicket).toHaveBeenCalledTimes(1);
    socket().onclose?.();
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
    expect(FakeSocket.all).toHaveLength(2);
    unmount();
    socket().onclose?.();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(FakeSocket.all).toHaveLength(2);
  });
});
