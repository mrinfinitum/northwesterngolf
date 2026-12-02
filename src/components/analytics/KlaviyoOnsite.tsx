import Script from "next/script";

/**
 * Klaviyo onsite script: signup forms built in Klaviyo, visitor identification, and
 * the product/cart events from src/lib/klaviyo.ts (queued on window._klOnsite, which
 * klaviyo.js reads when it loads).
 */
export function KlaviyoOnsite({ companyId }: { companyId: string }) {
  return <Script id="nwg-klaviyo" src={`https://static.klaviyo.com/onsite/js/${encodeURIComponent(companyId)}/klaviyo.js`} />;
}
