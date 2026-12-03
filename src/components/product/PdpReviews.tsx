import { KlaviyoProductReviews } from "./KlaviyoReviews";
import "./review-slider.css";

/** Customer reviews for this product, collected and shown by Klaviyo Reviews. */
export function PdpReviews({ productId }: { productId: string }) {
  return (
    <section aria-labelledby="nwg-pdp-reviews-heading" className="nwg-pdp-reviews" id="nwg-pdp-reviews">
      <div className="nwg-pdp-reviews__header">
        <p className="nwg-pdp-reviews__eyebrow">Reviews</p>
        <h2 className="nwg-pdp-reviews__heading" id="nwg-pdp-reviews-heading">Don’t Just Take Our Word For It</h2>
      </div>
      <KlaviyoProductReviews productId={productId} />
    </section>
  );
}
