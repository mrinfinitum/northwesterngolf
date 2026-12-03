"use client";

import { useEffect } from "react";
import { klaviyoEnabled } from "@/lib/klaviyo";

/**
 * Klaviyo Reviews widgets. klaviyo.js fills these empty divs (keyed by Shopify's numeric
 * product ID) with the star rating, review list and the "Write a review" form, and adds
 * AggregateRating to the product's JSON-LD. Settings and moderation live in Klaviyo
 * (Reviews > Settings > Onsite widgets). Only where klaviyo.js loads: see src/lib/klaviyo.ts.
 */

type KlaviyoReviewsWindow = { klReviewsObject?: { renderWidgets?: () => unknown } };

/**
 * The reviews module scans the page for empty widget divs once, when it first loads.
 * After a client-side navigation it is already loaded, so ask it to fill the new divs.
 */
function useRenderKlaviyoReviews(productId: string) {
  useEffect(() => {
    const reviews = (window as unknown as KlaviyoReviewsWindow).klReviewsObject;
    void reviews?.renderWidgets?.();
  }, [productId]);
}

export function KlaviyoStarRating({ productId, productTitle, productType }: { productId: string; productTitle: string; productType: string }) {
  if (!klaviyoEnabled) return null;
  return (
    <a className="nwg-pdp-rating" href="#nwg-pdp-reviews">
      <div className="klaviyo-star-rating-widget" data-id={productId} data-product-title={productTitle} data-product-type={productType} />
    </a>
  );
}

export function KlaviyoProductReviews({ productId }: { productId: string }) {
  useRenderKlaviyoReviews(productId);
  if (!klaviyoEnabled) {
    return <p className="nwg-pdp-reviews__note">Customer reviews and the review form load from Klaviyo on www.northwestern.golf.</p>;
  }
  return <div className="nwg-pdp-reviews__widget" data-id={productId} id="klaviyo-reviews-all" />;
}
