/**
 * Meta pixel ("Northwestern's Data", owned by the Northwestern Golf Clubs business and
 * connected to Shopify's Facebook & Instagram channel). Shopify checkout reports
 * InitiateCheckout and Purchase to the same pixel; this site sends the browsing events.
 * Content IDs are Shopify variant IDs, which is what the Meta catalog uses.
 */
export const META_PIXEL_ID = "1058499582905322";

type Fbq = (command: "track", event: string, params?: Record<string, unknown>) => void;

/** Sends a standard Meta event once the pixel is loaded. No-op where the pixel isn't rendered. */
export function trackMeta(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  let tries = 0;
  const attempt = () => {
    const fbq = (window as unknown as { fbq?: unknown }).fbq;
    if (typeof fbq === "function") (fbq as Fbq)("track", event, params);
    else if (++tries < 40) window.setTimeout(attempt, 250);
  };
  attempt();
}

/** Numeric Shopify ID from a GID or a GA item ID (shopify_US_<product>_<variant>). */
export function metaContentId(id: string) {
  return id.split(/[/_]/).pop() ?? id;
}
