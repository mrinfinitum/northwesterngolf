/**
 * Klaviyo onsite tracking (klaviyo.js). Shopify's Klaviyo app only sees Shopify-hosted
 * pages (checkout, orders), so this headless site sends "Viewed Product" and
 * "Added to Cart" itself; Klaviyo's browse and cart abandonment flows use them.
 * Events queue on window._klOnsite (klaviyo.js reads it when it loads), and only where
 * the script is rendered: production, or local dev with NEXT_PUBLIC_KLAVIYO_LOCAL=1.
 */

import type { Product, ProductVariant } from "@/lib/shopify";

/** Klaviyo public API key (site ID). Public by design: it is in every page's script URL. */
export const KLAVIYO_COMPANY_ID = "UTQkcx";

/** Klaviyo API revision sent with client API calls (reviews). */
export const KLAVIYO_REVISION = "2026-10-15";

export const klaviyoEnabled =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ||
  (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_KLAVIYO_LOCAL === "1");

function klaviyo(): unknown[][] | null {
  if (typeof window === "undefined" || !klaviyoEnabled) return null;
  const w = window as unknown as { _klOnsite?: unknown[][] };
  return (w._klOnsite ??= []);
}

/** Shopify's numeric ID from a GID ("gid://shopify/Product/123" -> "123"), as Klaviyo's catalog uses. */
export const numericId = (gid: string) => gid.split("/").pop() ?? gid;

function productPayload(product: Product, variant: ProductVariant) {
  const price = Number(variant.price.amount);
  const compareAt = Number(variant.compareAtPrice?.amount ?? 0);
  return {
    Brand: "Northwestern Golf",
    ...(compareAt > price ? { CompareAtPrice: compareAt } : {}),
    ImageURL: variant.image?.url ?? product.featuredImage?.url,
    Price: price,
    // Shopify's numeric product ID, so events match the catalog Klaviyo syncs from Shopify.
    ProductID: numericId(product.id),
    ProductName: product.title,
    SKU: variant.sku ?? undefined,
    URL: `${window.location.origin}/products/${product.handle}`,
    VariantID: numericId(variant.id),
    VariantName: variant.title,
  };
}

export function trackKlaviyoViewedProduct(product: Product, variant: ProductVariant) {
  const queue = klaviyo();
  if (!queue) return;
  const item = productPayload(product, variant);
  queue.push(["track", "Viewed Product", item]);
  queue.push(["trackViewedItem", {
    Images: item.ImageURL ? [item.ImageURL] : [],
    ItemId: item.ProductID,
    Metadata: { Brand: item.Brand, CompareAtPrice: item.CompareAtPrice, Price: item.Price },
    Title: item.ProductName,
    Url: item.URL,
  }]);
}

export function trackKlaviyoAddedToCart(product: Product, variant: ProductVariant) {
  const queue = klaviyo();
  if (!queue) return;
  const item = productPayload(product, variant);
  queue.push(["track", "Added to Cart", { ...item, $value: item.Price, AddedItemPrice: item.Price, AddedItemQuantity: 1 }]);
}

/**
 * Tells klaviyo.js who this visitor is once they give their email on one of the site's own
 * forms (Klaviyo's hosted forms do this themselves). Their product views and cart adds then
 * belong to their profile, so browse and cart flows can reach them. Identifying never
 * subscribes anyone: marketing consent comes only from the signup itself.
 */
export function identifyKlaviyo(email: string) {
  klaviyo()?.push(["identify", { email }]);
}
