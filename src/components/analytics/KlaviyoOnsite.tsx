import Script from "next/script";

/**
 * Klaviyo onsite script: signup forms built in Klaviyo, visitor identification, and
 * the product/cart events from src/lib/klaviyo.ts (queued on window._klOnsite, which
 * klaviyo.js reads when it loads).
 */
export function KlaviyoOnsite({ companyId }: { companyId: string }) {
  // After the page has loaded (forms open after a delay anyway); queued events wait for it.
  return <Script id="nwg-klaviyo" strategy="lazyOnload" src={`https://static.klaviyo.com/onsite/js/${encodeURIComponent(companyId)}/klaviyo.js`} />;
}
