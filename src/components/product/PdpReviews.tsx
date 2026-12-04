import { getProductReviews } from "@/lib/klaviyo-reviews";
import type { ProductReview } from "@/lib/product-content/reviews";
import { StarIcon } from "./icons";
import { ReviewForm } from "./ReviewForm";
import { ReviewSlider } from "./ReviewSlider";
import "./review-slider.css";

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-label={`Rated ${rating.toFixed(1)} out of 5 stars`} className="nwg-pdp-reviews__stars" role="img">
      {Array.from({ length: 5 }, (_, index) => (
        <StarIcon className={index < Math.round(rating) ? "is-filled" : undefined} key={index} />
      ))}
    </span>
  );
}

/** This product's customer reviews from Klaviyo Reviews, plus the "Write a review" form. */
export async function PdpReviews({ productId, productTitle }: { productId: string; productTitle: string }) {
  const { average, count, reviews } = await getProductReviews(productId);
  const cards: ProductReview[] = reviews.map((review) => ({
    body: review.reply ? `${review.body}\n\nNorthwestern Golf: ${review.reply}` : review.body,
    dateCreated: review.createdAt,
    helpful: { no: 0, yes: 0 },
    rating: review.rating,
    recommends: review.rating >= 4,
    reviewer: { name: review.author, verified: review.verified },
    title: review.title,
  }));

  return (
    <section aria-labelledby="nwg-pdp-reviews-heading" className="nwg-pdp-reviews" id="nwg-pdp-reviews">
      <div className="nwg-pdp-reviews__header">
        <p className="nwg-pdp-reviews__eyebrow">Reviews</p>
        <h2 className="nwg-pdp-reviews__heading" id="nwg-pdp-reviews-heading">
          {count > 0 ? "Don’t Just Take Our Word For It" : "Be the First to Review"}
        </h2>
        {count > 0 ? (
          <p className="nwg-pdp-reviews__summary">
            <Stars rating={average} />
            <span><strong>{average.toFixed(1)}</strong> out of 5 from {count} review{count === 1 ? "" : "s"}</span>
          </p>
        ) : (
          <p className="nwg-pdp-reviews__summary">Played the {productTitle}? Tell other golfers what you think.</p>
        )}
      </div>
      {count > 0 ? <ReviewSlider reviews={cards} /> : null}
      <div className="nwg-pdp-reviews__write">
        <ReviewForm productId={productId} productTitle={productTitle} />
      </div>
    </section>
  );
}
