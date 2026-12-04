import { cache } from "react";
import { KLAVIYO_COMPANY_ID, KLAVIYO_REVISION } from "@/lib/klaviyo";

/**
 * Customer reviews from Klaviyo Reviews, read server-side from its public client API
 * (Klaviyo: Reviews settings > General > API access > "Enable Client APIs"; no secret key).
 * The client API can't filter by product, so the store's reviews are fetched once (cached)
 * and grouped by Shopify product ID. Klaviyo's CDN (fast.a.klaviyo.com) also caches answers
 * for some minutes, so a newly published review can take a while to show.
 * Review text stays plain text and is rendered escaped.
 */
const REVIEWS_API = "https://a.klaviyo.com/client/reviews";
const PAGE_SIZE = 100;
const MAX_PAGES = 20;
const REVALIDATE_SECONDS = 900;

export type Review = {
  author: string;
  body: string;
  createdAt: string;
  id: string;
  /** Which product it reviews; set on store-wide reviews (Shopify title). */
  product?: { handle: string; id: string; title: string };
  rating: number;
  reply: string | null;
  title: string;
  verified: boolean;
};

export type ProductReviews = {
  average: number;
  count: number;
  reviews: Review[];
};

const NO_REVIEWS: ProductReviews = { average: 0, count: 0, reviews: [] };

// Klaviyo answers bursts (a build rendering many pages) with 429s; back off and retry.
const RETRY_DELAYS_MS = [500, 1500, 3000];

async function fetchWithRetry(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, {
      // Klaviyo's CDN keeps a copy per Accept-Language; Node's default "*" copy was seen hours
      // stale (showing rejected reviews as published), so ask for a fixed language.
      headers: { accept: "application/vnd.api+json", "accept-language": "en-US", revision: KLAVIYO_REVISION },
      next: { revalidate: REVALIDATE_SECONDS, tags: ["reviews"] },
    });
    const delay = RETRY_DELAYS_MS[attempt];
    if (response.ok || delay === undefined || (response.status !== 429 && response.status < 500)) return response;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

type KlaviyoReview = {
  attributes: {
    author?: string | null;
    content?: string | null;
    created?: string | null;
    product?: { external_id?: string | null } | null;
    public_reply?: { content?: string | null } | null;
    rating?: number | null;
    review_type?: string | null;
    status?: { value?: string | null } | null;
    title?: string | null;
    verified?: boolean | null;
  };
  id: string;
};

/** Shown on the site: published, featured included. */
const VISIBLE = new Set(["published", "featured"]);

/** Store display convention: first name and last initial ("Travis M."). */
function displayAuthor(author: string) {
  const [first, ...rest] = author.trim().split(/\s+/);
  const last = rest.at(-1);
  return first && last ? `${first} ${last.charAt(0).toUpperCase()}.` : author.trim() || "Anonymous";
}

/** Every published product review in Klaviyo, by Shopify product ID, newest first. Null if Klaviyo can't be reached. */
const getReviewsByProduct = cache(async (): Promise<Map<string, Review[]> | null> => {
  const byProduct = new Map<string, Review[]>();
  const first = new URL(REVIEWS_API);
  first.search = new URLSearchParams({
    company_id: KLAVIYO_COMPANY_ID,
    "fields[review]": "author,content,created,product.external_id,public_reply.content,rating,review_type,status,title,verified",
    "page[size]": String(PAGE_SIZE),
    sort: "-created",
  }).toString();

  try {
    let next: string | null = first.toString();
    for (let page = 0; next && page < MAX_PAGES; page += 1) {
      const response = await fetchWithRetry(next);
      if (!response.ok) return null;
      const data = (await response.json()) as { data?: KlaviyoReview[]; links?: { next?: string | null } };
      for (const { attributes, id } of data.data ?? []) {
        const productId = attributes.product?.external_id;
        if (
          !productId ||
          !attributes.rating ||
          !VISIBLE.has(attributes.status?.value ?? "published") ||
          attributes.review_type === "question" ||
          attributes.review_type === "store"
        ) continue;
        const list = byProduct.get(productId) ?? [];
        list.push({
          author: displayAuthor(attributes.author ?? ""),
          body: (attributes.content ?? "").trim(),
          createdAt: attributes.created ?? "",
          id,
          rating: attributes.rating,
          reply: attributes.public_reply?.content?.trim() || null,
          title: attributes.title?.trim() ?? "",
          verified: attributes.verified === true,
        });
        byProduct.set(productId, list);
      }
      next = data.links?.next ?? null;
    }
  } catch {
    return null;
  }

  for (const list of byProduct.values()) list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return byProduct;
});

/** Published reviews for a Shopify product (numeric ID), newest first. Empty if Klaviyo is unreachable. */
export async function getProductReviews(productId: string): Promise<ProductReviews> {
  const reviews = (await getReviewsByProduct())?.get(productId) ?? [];
  if (reviews.length === 0) return NO_REVIEWS;
  return { average: reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length, count: reviews.length, reviews };
}

/**
 * Published reviews of every other product, newest first, each tagged with its product ID
 * (handle and title from `products`; reviews of products not in it are left out). Shown when a
 * product has no reviews of its own, so the spot by the price is never empty.
 */
export async function getStoreReviews(
  excludeProductId: string,
  products: ReadonlyMap<string, { handle: string; title: string }>,
): Promise<ProductReviews> {
  const reviews: Review[] = [];
  for (const [productId, list] of (await getReviewsByProduct()) ?? []) {
    const product = products.get(productId);
    if (productId === excludeProductId || !product) continue;
    for (const review of list) reviews.push({ ...review, product: { ...product, id: productId } });
  }
  if (reviews.length === 0) return NO_REVIEWS;
  reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { average: reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length, count: reviews.length, reviews };
}

/** True when any product has a published review (skips the title lookup when none do). */
export async function hasAnyReviews() {
  return ((await getReviewsByProduct())?.size ?? 0) > 0;
}

const QUOTE_MIN = 40;
const QUOTE_MAX = 180;

/** The review's text, or for a long one its opening sentences ("…"); null if neither fits. */
function excerpt(review: Review) {
  const text = review.body.replace(/\s+/g, " ").trim();
  if (text.length <= QUOTE_MAX) return text.length >= QUOTE_MIN ? text : null;
  let cut = "";
  for (const sentence of text.match(/[^.!?]+[.!?]+/g) ?? []) {
    if ((cut + sentence).trim().length > QUOTE_MAX) break;
    cut += sentence;
  }
  cut = cut.trim();
  return cut.length >= QUOTE_MIN ? `${cut} …` : null;
}

export type ReviewQuote = { review: Review; text: string };

/** A five-star review to quote by the price: whole ones first, then verified ones. */
export function pickQuote(reviews: readonly Review[]): ReviewQuote | null {
  return (
    reviews
      .filter((review) => review.rating >= 5)
      .map((review) => ({ review, text: excerpt(review) }))
      .filter((item): item is ReviewQuote => item.text !== null)
      .sort((a, b) => Number(a.text.endsWith("…")) - Number(b.text.endsWith("…")) || Number(b.review.verified) - Number(a.review.verified))[0] ?? null
  );
}
