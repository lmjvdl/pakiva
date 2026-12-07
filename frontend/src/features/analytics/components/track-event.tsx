"use client";

import { useEffect } from "react";

import { track, type AnalyticsEvent } from "@/lib/analytics/events";

interface TrackEventProps {
  event: AnalyticsEvent;
  /** When set, the event is sent once per browser session for this key (e.g. an order number). */
  onceKey?: string;
}

/** Fires one analytics event when it mounts (view_item on a product page, purchase on the payment result). */
export function TrackEvent({ event, onceKey }: TrackEventProps) {
  useEffect(() => {
    if (onceKey) {
      const storageKey = `analytics:${event.name}:${onceKey}`;
      if (window.sessionStorage.getItem(storageKey)) return;
      window.sessionStorage.setItem(storageKey, "1");
    }
    track(event);
    // The event is a one-shot description of the page that mounted it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
