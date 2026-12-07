/**
 * Where a shopper came from (ad UTMs, click IDs, referrer, landing page), kept in a
 * first-party cookie so checkout can hand it to Shopify. Without this every order shows
 * "northwestern.golf" as its source, because Shopify only sees the checkout visit.
 * Last non-direct touch wins: a visit with UTMs, a click ID or an outside referrer
 * replaces what's stored; direct visits and internal page loads keep it.
 */
export const ATTRIBUTION_COOKIE = "nwg_attr";
export const ATTRIBUTION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

/** UTM parameters, also appended to the checkout URL so Shopify's own reports pick them up. */
export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"] as const;
/** Ad click IDs and Meta's campaign/ad IDs (from the ad URL parameters). */
export const CLICK_KEYS = ["fbclid", "gclid", "gbraid", "wbraid", "msclkid", "campaign_id", "ad_id"] as const;
export const ATTRIBUTION_KEYS = [...UTM_KEYS, ...CLICK_KEYS, "referrer", "landing_page", "first_seen"] as const;

export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>>;

const MAX_VALUE_LENGTH = 255;

/** Keeps only known keys with short string values (the cookie is shopper-controlled). */
export function cleanAttribution(value: unknown): Attribution {
  if (!value || typeof value !== "object") return {};
  const clean: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const raw = (value as Record<string, unknown>)[key];
    if (typeof raw === "string" && raw.trim()) clean[key] = raw.trim().slice(0, MAX_VALUE_LENGTH);
  }
  return clean;
}

export function parseAttributionCookie(raw: string | undefined): Attribution {
  if (!raw) return {};
  try {
    return cleanAttribution(JSON.parse(decodeURIComponent(raw)));
  } catch {
    return {};
  }
}
