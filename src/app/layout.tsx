import type { Metadata } from "next";
import { Barlow } from "next/font/google";
import { AttributionCapture } from "@/components/analytics/AttributionCapture";
import { GoogleTag } from "@/components/analytics/GoogleTag";
import { KlaviyoOnsite } from "@/components/analytics/KlaviyoOnsite";
import { MetaPixel } from "@/components/analytics/MetaPixel";
import { CLARITY_PROJECT_ID, MicrosoftClarity } from "@/components/analytics/MicrosoftClarity";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { siteUrl } from "@/config/site";
import { GOOGLE_TAG_ID } from "@/lib/analytics";
import { KLAVIYO_COMPANY_ID, klaviyoEnabled } from "@/lib/klaviyo";
import { META_PIXEL_ID } from "@/lib/meta-pixel";
import { defaultShareImage, openGraphBase } from "@/lib/seo";
import "./globals.css";

// Only production reports to Google Analytics, Meta and Clarity; previews (dev.northwestern.golf) stay out of the data.
const isProduction = process.env.VERCEL_ENV === "production";
// Local check of the Meta pixel: META_PIXEL_LOCAL=1 npm run dev
const showMetaPixel = isProduction || (process.env.NODE_ENV === "development" && process.env.META_PIXEL_LOCAL === "1");

const barlow = Barlow({
  display: "swap",
  // No italic files: the CSS never sets italic, and the odd <em> in Shopify content is
  // slanted by the browser. Halves the font preloads every page waits on (10 → 5).
  style: ["normal"],
  subsets: ["latin"],
  variable: "--font-barlow",
  // 400 and 700 match the live theme; 500 for contact details, 600 for the header navigation, 800 for promo headlines.
  weight: ["400", "500", "600", "700", "800"],
});

// Preview builds of the dev branch resolve share images against dev.northwestern.golf,
// so link previews there show files that only exist on the new site. Production uses www.
const metadataOrigin =
  process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "dev"
    ? "https://dev.northwestern.golf"
    : siteUrl;

export const metadata: Metadata = {
  metadataBase: new URL(metadataOrigin),
  // Google Search Console token carried over from the Shopify theme so the existing property stays verified.
  // Meta Business Manager domain verification for northwestern.golf (Brand Safety → Domains).
  verification: {
    google: "wLqi7euXlFlDl5Mya7GEWBaUAvHOteY6_saJvnYqcoA",
    other: { "facebook-domain-verification": "3nk2qavm7q17dlwcswxbrwnj0f1t7q" },
  },
  title: {
    default: "Northwestern Golf",
    template: "%s | Northwestern Golf",
  },
  description:
    "John Daly Signature golf club sets from Northwestern Golf: complete men's and junior sets with a matching stand bag, priced for the people.",
  // No canonical here: it would be inherited by every route that doesn't set
  // its own (cart, 404s), pointing them all at the homepage.
  openGraph: openGraphBase,
  twitter: { card: "summary_large_image", images: [defaultShareImage.url] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html className={barlow.variable} lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header />
        <main id="main-content">{children}</main>
        <Footer />
        <AttributionCapture />
        {showMetaPixel ? <MetaPixel id={META_PIXEL_ID} /> : null}
        {klaviyoEnabled ? <KlaviyoOnsite companyId={KLAVIYO_COMPANY_ID} /> : null}
        {isProduction ? <MicrosoftClarity id={CLARITY_PROJECT_ID} /> : null}
      </body>
      {isProduction ? <GoogleTag id={GOOGLE_TAG_ID} /> : null}
    </html>
  );
}
