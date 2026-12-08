/**
 * Theme/Admin-only collection settings that the tokenless Storefront API does
 * not expose. Product order for the default view always comes from Shopify
 * (`COLLECTION_DEFAULT`); this config only supplies the "Sort by" label the
 * live theme shows for each collection's Admin default sort order, captured
 * from northwestern.golf. Unknown collections fall back to the store-wide
 * convention (price, high to low).
 */
export const collectionDefaultSort: Record<string, string> = {
  "mens-collection": "manual",
};

export const FALLBACK_COLLECTION_SORT = "price-descending";

/**
 * `/collections/all` (a Shopify virtual collection). Its H1 matches the page title
 * keyword, "Golf Club Sets". It opens cheapest first (Junior 5-8, Junior 9-12, then Men's).
 */
export const allProductsCollection = {
  defaultSort: "price-ascending",
  eyebrow: "The John Daly Signature Series",
  title: "John Daly Golf Club Sets",
  // Crawlable intro under the H1 (the grid itself is product cards).
  intro:
    "Every set in the John Daly Signature line: the men's complete set and junior sets for ages 5-8 and 9-12, each with a matching stand bag. 30-day returns and a 1-year warranty on every set.",
} as const;
