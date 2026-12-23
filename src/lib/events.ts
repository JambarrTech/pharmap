"use client";

export type EventType =
  | "screen_view"
  | "call_click"
  | "route_click"
  | "whatsapp_share"
  | "search"
  | "search_no_result"
  | "awa_question";

export function trackEvent(type: EventType, data: { placeId?: number; query?: string; path?: string; metadata?: unknown } = {}) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ type, path: data.path ?? window.location.pathname, ...data });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
  } catch {
    // jamais bloquant
  }
}
