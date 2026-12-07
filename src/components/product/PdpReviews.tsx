import { getProductReviews } from "@/lib/klaviyo-reviews";
import { StarIcon } from "./icons";
import { ReviewForm } from "./ReviewForm";
import { ReviewList } from "./ReviewList";
import "./review-slider.css";
import "./pdp-reviews.css";

export function ReviewStars({ rating, size }: { rating: number; size: "lg" | "md" }) {
  return (
    <span aria-hidden="true" className={`nwg-reviews__stars nwg-reviews__stars--${size}`}>
      {Array.from({ length: 5 }, (_, index) => (
        <StarIcon className={index < Math.round(rating) ? "is-filled" : undefined} key={index} />
      ))}
    </span>
  );
}

/**
 * This product's own customer reviews from Klaviyo Reviews (never another product's), laid
 * out like Ping's: average, star breakdown and "Write a review" on a grey panel, then a white card per review.
 */
export async function PdpReviews({ productId, productTitle }: { productId: string; productTitle: string }) {
  const { average, count, reviews } = await getProductReviews(productId);
  const form = <ReviewForm productId={productId} productTitle={productTitle} />;
  // How many reviews gave 5, 4, 3, 2 and 1 stars.
  const distribution = [5, 4, 3, 2, 1].map((stars) => reviews.filter((review) => Math.round(review.rating) === stars).length);

  return (
    <section aria-labelledby="nwg-reviews-title" className="nwg-reviews" id="nwg-pdp-reviews">
      <div className="nwg-reviews__container">
        <h2 className="nwg-reviews__title" id="nwg-reviews-title">Reviews</h2>

        {count === 0 ? (
          <div className="nwg-reviews__empty">
            <p className="nwg-reviews__empty-title">No reviews yet</p>
            <p>Played the {productTitle}? Tell other golfers what you think.</p>
            {form}
          </div>
        ) : (
          <div className="nwg-reviews__panel">
            <div className="nwg-reviews__summary">
              <div className="nwg-reviews__average">
                <p className="nwg-reviews__score">{average.toFixed(1)}</p>
                <div>
                  <ReviewStars rating={average} size="lg" />
                  <p className="nwg-reviews__based">
                    <span className="sr-only">Rated {average.toFixed(1)} out of 5. </span>
                    Based on {count} review{count === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <dl className="nwg-reviews__histogram">
                {distribution.map((stars, index) => (
                  <div className="nwg-reviews__bar" key={index}>
                    <dt>
                      {5 - index}
                      <span className="sr-only"> stars</span>
                      <span aria-hidden="true"> ★</span>
                    </dt>
                    <dd>
                      <span aria-hidden="true" className="nwg-reviews__track">
                        <span className="nwg-reviews__fill" style={{ width: `${(stars / count) * 100}%` }} />
                      </span>
                      <span className="nwg-reviews__bar-count">{stars}</span>
                    </dd>
                  </div>
                ))}
              </dl>

              {/* "Write a review" sits on the right of the summary; the form opens full width below it. */}
              {form}
            </div>

            <ReviewList reviews={reviews} />
          </div>
        )}
      </div>
    </section>
  );
}
