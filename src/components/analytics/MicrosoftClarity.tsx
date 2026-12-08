import Script from "next/script";
import { OPTED_OUT_EXPRESSION } from "@/lib/privacy";

/**
 * Microsoft Clarity (heatmaps and session recordings), project zml4gedx88. Clarity
 * masks form inputs by default. Browsers that opted out of "sale/sharing" (Global
 * Privacy Control or the opt-out cookie) keep analytics but get ad storage denied
 * through Clarity's consent API, the same split the Google tag uses.
 * Clarity's Google Analytics integration (set in the Clarity dashboard) reads the
 * Google tag on this page and adds each session's Clarity playback URL to GA4.
 */
export const CLARITY_PROJECT_ID = "zml4gedx88";
const CLARITY_HOSTNAME = "www.northwestern.golf";

export function MicrosoftClarity({ id }: { id: string }) {
  // Only real visits to the live site: not *.vercel.app copies of a production build,
  // and not automated browsers (Lighthouse, PageSpeed, Playwright set navigator.webdriver).
  const init = `
if (location.hostname === ${JSON.stringify(CLARITY_HOSTNAME)} && !navigator.webdriver) {
(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(id)});
if (${OPTED_OUT_EXPRESSION}) clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
}`;

  // After the page has loaded: recordings don't need the first second, and it keeps the
  // hero paint (LCP) off the main thread's critical path.
  return <Script dangerouslySetInnerHTML={{ __html: init }} id="nwg-clarity" strategy="lazyOnload" />;
}
