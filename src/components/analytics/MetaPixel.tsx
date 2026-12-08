import Script from "next/script";
import { OPTED_OUT_EXPRESSION } from "@/lib/privacy";
import { MetaPixelPageViews } from "./MetaPixelPageViews";

/**
 * Meta (Facebook/Instagram) pixel for the storefront. Shopify's Facebook & Instagram
 * channel only tracks its own checkout pages, so page views, product views and
 * add-to-carts on this site are sent from here. Browsers that opted out of
 * "sale/sharing" (Global Privacy Control or the opt-out cookie) get consent revoked
 * before init, so the pixel sends nothing for them.
 */
export function MetaPixel({ id }: { id: string }) {
  const init = `
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
if (${OPTED_OUT_EXPRESSION}) fbq('consent', 'revoke');
fbq('init', ${JSON.stringify(id)});`;
  // PageView (with its event ID for the Conversions API copy) comes from MetaPixelPageViews.

  return (
    <>
      {/* After the page has loaded, for speed; trackMeta sends the server copy at once. */}
      <Script dangerouslySetInnerHTML={{ __html: init }} id="nwg-meta-pixel" strategy="lazyOnload" />
      <MetaPixelPageViews />
    </>
  );
}
