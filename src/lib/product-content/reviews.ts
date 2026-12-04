/** Review shape used by the homepage testimonials slider. Product-page reviews come from Klaviyo Reviews. */
export type ProductReview = {
  body: string;
  dateCreated: string;
  helpful: { no: number; yes: number };
  rating: number;
  recommends: boolean;
  reviewer: { name: string; verified: boolean };
  title: string;
};
