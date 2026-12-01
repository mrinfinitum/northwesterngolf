import { hasGlobalPrivacyControl, hasOptOutCookie } from "./privacy";

/**
 * Meta pixel ("Northwestern's Data", owned by the Northwestern Golf Clubs business and
 * connected to Shopify's Facebook & Instagram channel). Shopify checkout reports
 * InitiateCheckout and Purchase to the same pixel; this site sends the browsing events.
 * Content IDs are Shopify variant IDs, which is what the Meta catalog uses.
 *
 * Every event goes out twice with one event ID: from the browser (fbq) and from our
 * server through the Conversions API (/api/meta-events), so ad blockers and Safari's
 * tracking limits don't hide it. Meta de-duplicates the pair on event name + event ID.
 */
export const META_PIXEL_ID = "1058499582905322";

/** Browsing events the Conversions API route accepts. */
export const META_SERVER_EVENTS = ["PageView", "ViewContent", "AddToCart"] as const;
export type MetaServerEvent = (typeof META_SERVER_EVENTS)[number];

type Fbq = (command: "track", event: string, params?: Record<string, unknown>, options?: { eventID: string }) => void;

function newEventId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Server copy of the event (Conversions API). Fire-and-forget; survives page unloads. */
function sendServerEvent(event: string, eventId: string, params?: Record<string, unknown>) {
  if (!(META_SERVER_EVENTS as readonly string[]).includes(event)) return;
  if (hasGlobalPrivacyControl() || hasOptOutCookie()) return;
  const body = JSON.stringify({ event, eventId, params: params ?? {}, url: window.location.href });
  try {
    if (navigator.sendBeacon?.("/api/meta-events", new Blob([body], { type: "application/json" }))) return;
  } catch {
    // Fall through to fetch.
  }
  void fetch("/api/meta-events", { body, headers: { "content-type": "application/json" }, keepalive: true, method: "POST" }).catch(() => {});
}

/** Sends a standard Meta event once the pixel is loaded. No-op where the pixel isn't rendered. */
export function trackMeta(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const eventId = newEventId();
  let tries = 0;
  const attempt = () => {
    const fbq = (window as unknown as { fbq?: unknown }).fbq;
    if (typeof fbq === "function") {
      (fbq as Fbq)("track", event, params, { eventID: eventId });
      sendServerEvent(event, eventId, params);
    } else if (++tries < 40) window.setTimeout(attempt, 250);
  };
  attempt();
}

/** Numeric Shopify ID from a GID or a GA item ID (shopify_US_<product>_<variant>). */
export function metaContentId(id: string) {
  return id.split(/[/_]/).pop() ?? id;
}
