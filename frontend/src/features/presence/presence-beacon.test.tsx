import { render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { PresenceBeacon } from "./presence-beacon";

afterEach(() => vi.restoreAllMocks());

it("sends an anonymous heartbeat with a stable visitor id", () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, message: "", data: null, errors: null })));
  vi.stubGlobal("fetch", fetchMock);
  render(<PresenceBeacon />);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { id: string };
  expect(body.id).toBe(localStorage.getItem("visitor-id"));
});
