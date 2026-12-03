import type { NextConfig } from "next";
import { legacyRedirects, policiesHostRedirects } from "./src/config/legacy-redirects";

// Shopify customer accounts (new) for shop 72808693923, served on its primary
// customer accounts domain (shopify.com/72808693923/account redirects here).
const SHOPIFY_CUSTOMER_ACCOUNT_URL = "https://account.northwestern.golf/";

const isDev = process.env.NODE_ENV === "development";
const isPreview = process.env.VERCEL_ENV === "preview";

// Shopify serves product images and Instafeed serves Instagram media. Every form
// (search, filters, contact via a server action) posts to this site only.
const MEDIA_ORIGINS = "https://cdn.shopify.com https://*.cdninstagram.com https://*.fbcdn.net";
// The Vercel toolbar is injected on preview deployments only.
const VERCEL_TOOLBAR = isPreview ? " https://vercel.live https://*.vercel.live" : "";

// Google tag GT-5R3QNQJ8 (GA4 + the Google Ads destination Shopify's Google & YouTube
// app adds). Origins from Google's CSP guide for GA4 and Google Ads:
// https://developers.google.com/tag-platform/security/guides/csp
const GOOGLE_SCRIPT = " https://*.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com";
// A wildcard doesn't cover the bare host, so analytics.google.com (GA4 hits),
// stats.g.doubleclick.net (Google signals) and Merchant Center analytics are listed too.
const GOOGLE_IMG = " https://*.google-analytics.com https://*.googletagmanager.com https://googleads.g.doubleclick.net https://stats.g.doubleclick.net https://www.google.com";
const GOOGLE_CONNECT = " https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://*.googletagmanager.com https://googleads.g.doubleclick.net https://stats.g.doubleclick.net https://www.google.com https://pagead2.googlesyndication.com https://www.merchant-center-analytics.goog";
const GOOGLE_FRAME = "https://td.doubleclick.net https://www.googletagmanager.com";
// Meta pixel: fbevents.js from connect.facebook.net, events to www.facebook.com/tr (image, beacon or form post).
// https://developers.facebook.com/docs/meta-pixel/advanced/content-security-policy
const META_SCRIPT = " https://connect.facebook.net";
const META_IMG = " https://www.facebook.com";
const META_CONNECT = " https://connect.facebook.net https://www.facebook.com";
// Larger pixel events (content IDs, event IDs) don't fit a GET: fbevents.js posts them
// through a hidden form into a hidden www.facebook.com iframe, which needs both of these.
const META_FRAME = " https://www.facebook.com";
const META_FORM = " https://www.facebook.com";
// Microsoft Clarity: the tag from www.clarity.ms loads scripts.clarity.ms and uploads to
// *.clarity.ms (plus c.bing.com for its Microsoft Ads link).
// https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-csp
const CLARITY_SCRIPT = " https://www.clarity.ms https://scripts.clarity.ms";
const CLARITY_IMG = " https://*.clarity.ms https://c.bing.com";
const CLARITY_CONNECT = " https://*.clarity.ms https://c.bing.com";
// Klaviyo onsite (klaviyo.js, signup forms, tracking). Forms pull styles and fonts from
// Klaviyo and Google Fonts, and form images from Klaviyo's CloudFront bucket.
// Origins from Klaviyo's content security policy help article.
const KLAVIYO_SCRIPT = " https://*.klaviyo.com";
const KLAVIYO_STYLE = " https://*.klaviyo.com https://fonts.googleapis.com";
const KLAVIYO_FONT = " https://*.klaviyo.com https://fonts.gstatic.com";
// Review photos come from Klaviyo's S3 bucket (klaviyo.s3.amazonaws.com).
const KLAVIYO_IMG = " https://*.klaviyo.com https://d3k81ch9hvuctc.cloudfront.net https://klaviyo.s3.amazonaws.com";
const KLAVIYO_CONNECT = " https://*.klaviyo.com";

// Static rendering is kept, so scripts use 'unsafe-inline' rather than per-request
// nonces (Next.js "Without Nonces" CSP); everything else is locked to known origins.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${GOOGLE_SCRIPT}${META_SCRIPT}${CLARITY_SCRIPT}${KLAVIYO_SCRIPT}${VERCEL_TOOLBAR}`,
  `style-src 'self' 'unsafe-inline'${KLAVIYO_STYLE}${VERCEL_TOOLBAR}`,
  `img-src 'self' data: blob: ${MEDIA_ORIGINS}${GOOGLE_IMG}${META_IMG}${CLARITY_IMG}${KLAVIYO_IMG}${isPreview ? " https://vercel.live https://vercel.com" : ""}`,
  `media-src 'self' ${MEDIA_ORIGINS}`,
  `font-src 'self'${KLAVIYO_FONT}${isPreview ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self'${GOOGLE_CONNECT}${META_CONNECT}${CLARITY_CONNECT}${KLAVIYO_CONNECT}${isPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""}${isDev ? " ws:" : ""}`,
  `frame-src ${GOOGLE_FRAME}${META_FRAME}${isPreview ? " https://vercel.live" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self'${META_FORM}`,
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  // ~20 KB of CSS, inlined so first-time mobile visitors don't wait on render-blocking stylesheets.
  experimental: { inlineCss: true },
  poweredByHeader: false,
  async headers() {
    const headers = [...securityHeaders];
    // Keep preview builds (dev.northwestern.golf) out of search results.
    if (isPreview) headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    return [{ headers, source: "/:path*" }];
  },
  async redirects() {
    const account = ["/account", "/account/:path*", "/customer_authentication/:path*"].map((source) => ({
      destination: SHOPIFY_CUSTOMER_ACCOUNT_URL,
      permanent: false,
      source,
    }));
    return [...policiesHostRedirects, ...account, ...legacyRedirects];
  },
  images: {
    // AVIF first (typically 20–40% smaller than WebP), WebP for older browsers.
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
        pathname: "/s/files/**",
      },
      {
        protocol: "https",
        hostname: "northwestern.golf",
        pathname: "/cdn/shop/**",
      },
    ],
  },
};

export default nextConfig;
