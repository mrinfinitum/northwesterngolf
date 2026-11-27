import { SHOW_PREORDER } from "@/config/promo";
import type { Product, ProductVariant } from "@/lib/shopify/types";

/** Sellable with no stock on hand: Shopify's "Continue selling when out of stock". */
export function isPreorderVariant(variant: Pick<ProductVariant, "availableForSale" | "currentlyNotInStock"> | null | undefined) {
  return SHOW_PREORDER && Boolean(variant?.availableForSale && variant.currentlyNotInStock);
}

/** Every sellable variant is a pre-order (nothing ships today). */
export function isPreorderProduct(product: Pick<Product, "availableForSale" | "variants">) {
  const sellable = product.variants.filter((variant) => variant.availableForSale);
  return product.availableForSale && sellable.length > 0 && sellable.every(isPreorderVariant);
}

/**
 * Can a shopper add this variant right now? With pre-orders off, a variant Shopify
 * still sells with no stock on hand ("Continue selling when out of stock") counts as
 * unavailable, so it shows "Coming soon" instead of an Add to cart that fails.
 */
export function isPurchasable(variant: Pick<ProductVariant, "availableForSale" | "currentlyNotInStock"> | null | undefined) {
  return Boolean(variant?.availableForSale && (SHOW_PREORDER || !variant.currentlyNotInStock));
}

/** At least one variant can be added to the cart. */
export function isProductPurchasable(product: Pick<Product, "availableForSale" | "variants">) {
  return product.availableForSale && product.variants.some(isPurchasable);
}
