import { fetchRealtimeTicket, realtimeSocketUrl } from "@/features/admin/lib/realtime/socket";

const FIRST_DELAY_MS = 2_000;
const MAX_DELAY_MS = 60_000;
/** Only a connection that lasted this long counts as good; one that drops at once must not restart the delays. */
const STABLE_MS = 30_000;

export interface LiveConnection {
  /** Ask the server for the current numbers now (nothing happens while disconnected). */
  refresh: () => void;
  close: () => void;
}

/**
 * Keep one WebSocket to the admin stream open. Every connection needs a new single-use ticket, so after a drop the waits
 * double up to a minute, and nothing is tried while the browser is offline.
 */
export function openLiveConnection(onMessage: (data: unknown) => void): LiveConnection {
  let socket: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let failures = 0;

  const retry = () => {
    if (stopped) return;
    const delay = Math.min(FIRST_DELAY_MS * 2 ** failures, MAX_DELAY_MS);
    failures += 1;
    clearTimeout(timer);
    timer = setTimeout(connect, delay);
  };

  async function connect(): Promise<void> {
    if (stopped) return;
    if (!navigator.onLine) return void window.addEventListener("online", connect, { once: true });
    const ticket = await fetchRealtimeTicket();
    if (stopped) return;
    if (!ticket) return retry();
    const current = new WebSocket(realtimeSocketUrl(ticket));
    let openedAt = 0;
    socket = current;
    current.onopen = () => {
      openedAt = Date.now();
    };
    current.onmessage = (raw) => {
      try {
        onMessage(JSON.parse(String(raw.data)));
      } catch {
        // Not JSON: nothing we sent, so it is ignored.
      }
    };
    current.onclose = () => {
      if (openedAt && Date.now() - openedAt >= STABLE_MS) failures = 0;
      retry();
    };
  }

  void connect();
  return {
    refresh: () => {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ action: "refresh" }));
    },
    close: () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", connect);
      socket?.close();
    },
  };
}
