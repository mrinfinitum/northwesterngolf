/**
 * Launch promotions. Edit these values to change the copy site-wide.
 *
 * Pre-orders: a variant is a pre-order when Shopify still sells it
 * ("Continue selling when out of stock") but it has no stock. Once the 3PL
 * syncs inventory, in-stock variants switch back to "Add to cart" on their own.
 *
 * The 20% discount itself lives in Shopify (compare-at prices), which drives the
 * struck-through prices and "Save" badges. This file only sets the messaging.
 */

/**
 * Pre-order messaging on/off. When false, out-of-stock-but-sellable variants show
 * as ordinary "Add to cart" items: no Pre-order badges, buttons, notes or cart labels.
 */
export const SHOW_PREORDER = false;

/** Shown next to every pre-order button, badge and cart line, and saved on the order line. */
export const PREORDER_SHIP_NOTE = "Ships by Dec 1";

/** Label for a variant Shopify isn't selling yet (in place of "Sold out"). */
export const UNAVAILABLE_LABEL = "Coming soon";

/** Shown under the disabled buy button for a variant that isn't selling yet. */
export const UNAVAILABLE_NOTE = "Available in January.";

/** Longer reassurance on the product page. */
export const PREORDER_DELIVERY_NOTE = "Every pre-order ships by December 1, in plenty of time for Christmas.";

export type PromoBar = {
  cta: { href: string; label: string };
  /** ISO date-time the event ends. Shows a countdown when set; the bar hides itself after it passes. */
  endsAt: string | null;
  /** Big homepage hero copy, laid over the video while the event runs. */
  hero: { cta: string; eyebrow: string; note: string };
  label: string;
  offer: string;
  subline: string;
};

/** Bar above the header. Set to null to hide it. */
export const promoBar: PromoBar | null = {
  cta: { href: "/collections/all", label: "Shop sets" },
  // Cyber Monday, 11:00 PM Central (CST).
  endsAt: "2026-11-30T23:00:00-06:00",
  hero: {
    cta: "Shop the sets",
    eyebrow: "John Daly Signature Sets",
    note: "Ends Cyber Monday",
  },
  label: "Launch Event",
  offer: "20% off sitewide",
  subline: "John Daly Signature Sets",
};
