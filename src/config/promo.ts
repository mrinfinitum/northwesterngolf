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

/**
 * Promo events in order. The site shows the first one that hasn't ended yet and
 * switches to the next when its countdown runs out (no deploy needed). Once the
 * last one ends, the bar, hero panel and product-page strip hide themselves.
 * Empty the list to hide them all.
 */
export const promoEvents: PromoBar[] = [
  {
    cta: { href: "/collections/all", label: "Shop sets" },
    // Cyber Monday, 11:00 PM Central (CST).
    endsAt: "2026-11-30T23:00:00-06:00",
    hero: {
      cta: "Shop the sets",
      eyebrow: "John Daly Golf Clubs",
      note: "Ends Cyber Monday",
    },
    label: "Launch Event",
    offer: "20% off sitewide",
    subline: "John Daly Signature Sets",
  },
  {
    cta: { href: "/collections/all", label: "Shop sets" },
    // Wednesday Dec 2, 11:59 PM Eastern, matching the Meta campaign end.
    endsAt: "2026-12-02T23:59:00-05:00",
    hero: {
      cta: "Shop the sets",
      eyebrow: "John Daly Golf Clubs",
      note: "Ends Wednesday",
    },
    label: "Extended Launch Event",
    offer: "20% off sitewide",
    subline: "John Daly Signature Sets",
  },
  {
    cta: { href: "/collections/all", label: "Shop sets" },
    // Wednesday Dec 9, 11:59 PM Eastern. Free shipping is the Shopify code GRIPIT
    // (standard shipping, ends Dec 9 at 10:59 PM Central = 11:59 PM Eastern).
    endsAt: "2026-12-09T23:59:00-05:00",
    hero: {
      cta: "Shop the sets",
      eyebrow: "John Daly Golf Clubs",
      note: "Free shipping with code GRIPIT. Ends Wednesday.",
    },
    label: "Launch Event",
    offer: "20% off + free shipping",
    subline: "Use code GRIPIT at checkout",
  },
  {
    cta: { href: "/collections/all", label: "Shop sets" },
    // Christmas Day, 11:59 PM Eastern. Free shipping is the Shopify code GRIPIT
    // (standard shipping), extended to the same end. The Shopify compare-at
    // prices must stay in place until then.
    endsAt: "2026-12-25T23:59:00-05:00",
    hero: {
      cta: "Shop the sets",
      eyebrow: "John Daly Golf Clubs",
      note: "Free shipping with code GRIPIT. Ends Christmas Day.",
    },
    label: "Holiday Event",
    offer: "20% off + free shipping",
    subline: "Use code GRIPIT at checkout",
  },
];
