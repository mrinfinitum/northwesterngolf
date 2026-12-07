"use client";

import { useEffect } from "react";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE_SECONDS,
  CLICK_KEYS,
  UTM_KEYS,
  type Attribution,
  cleanAttribution,
} from "@/lib/attribution";

/** Hosts that count as "us", so moving between the site and checkout isn't a new source. */
const OWN_HOSTS = /(^|\.)northwestern\.golf$|(^|\.)myshopify\.com$|(^|\.)shopify\.com$|^localhost$/i;

function externalReferrer() {
  try {
    const host = new URL(document.referrer).hostname;
    return host && !OWN_HOSTS.test(host) ? host : "";
  } catch {
    return "";
  }
}

/** Records the visit's source on landing (see src/lib/attribution.ts). Renders nothing. */
export function AttributionCapture() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tagged = [...UTM_KEYS, ...CLICK_KEYS].some((key) => params.get(key));
    const referrer = externalReferrer();
    if (!tagged && !referrer) return;

    const touch: Record<string, string> = {
      first_seen: new Date().toISOString(),
      landing_page: window.location.pathname,
      referrer,
    };
    for (const key of [...UTM_KEYS, ...CLICK_KEYS]) {
      const value = params.get(key);
      if (value) touch[key] = value;
    }
    const value: Attribution = cleanAttribution(touch);
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; Max-Age=${ATTRIBUTION_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
  }, []);

  return null;
}
