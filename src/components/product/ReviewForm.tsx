"use client";

import { useId, useState, type FormEvent } from "react";
import { identifyKlaviyo, KLAVIYO_COMPANY_ID, KLAVIYO_REVISION } from "@/lib/klaviyo";
import { StarIcon } from "./icons";

type Status = { state: "idle" | "sending" | "sent" | "blocked" } | { message: string; state: "error" };

const CREATE_REVIEW = `https://a.klaviyo.com/client/reviews?company_id=${KLAVIYO_COMPANY_ID}`;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TRY_AGAIN = "Your review didn’t send. Please try again, or email info@northwestern.golf.";
const BLOCKED =
  "Your browser or an ad blocker stopped the review from sending. Turn it off for this site and try again, or email info@northwestern.golf.";

/** Klaviyo's reason for refusing a review (JSON:API errors), worded for the shopper. */
async function refusalMessage(response: Response) {
  let detail = "";
  try {
    const body = (await response.json()) as { errors?: Array<{ detail?: string; title?: string }> };
    detail = body.errors?.[0]?.detail?.trim() || body.errors?.[0]?.title?.trim() || "";
  } catch {
    // Not JSON (a proxy or an outage page).
  }
  if (response.status === 429) return "Too many reviews were sent from here just now. Please wait a minute and try again.";
  if (!detail) return `${TRY_AGAIN} (Error ${response.status})`;
  return `Your review didn’t send: ${detail.replace(/\.?$/, ".")} Please fix that and try again, or email info@northwestern.golf.`;
}
const RATING_LABELS = ["1 star: Poor", "2 stars: Fair", "3 stars: Good", "4 stars: Great", "5 stars: Excellent"];

/** Only Vercel deployments (www and dev.northwestern.golf) send; local builds never do. */
const submissionEnabled = Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);

/**
 * "Write a review" on a product page. The browser sends it straight to Klaviyo Reviews'
 * client API (Klaviyo blocks that endpoint for server-to-server calls). A hidden honeypot
 * field catches simple bots; Klaviyo's bot protection and publishing rules do the rest
 * (by default 4 and 5 stars publish on their own, the rest wait for approval).
 */
export function ReviewForm({ productId, productTitle }: { productId: string; productTitle: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [status, setStatus] = useState<Status>({ state: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submissionEnabled) return setStatus({ state: "blocked" });
    if (status.state === "sending") return;
    if (rating === 0) return setStatus({ message: "Choose a star rating.", state: "error" });

    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    // Bots fill every field; people never see this one.
    if (text("website")) return setStatus({ state: "sent" });
    const content = text("review");
    const author = text("name");
    const email = text("email");
    if (!EMAIL.test(email)) return setStatus({ message: "Enter a valid email address.", state: "error" });
    if (!content || !author) return setStatus({ message: TRY_AGAIN, state: "error" });

    setStatus({ state: "sending" });
    try {
      const response = await fetch(CREATE_REVIEW, {
        body: JSON.stringify({
          data: {
            attributes: {
              author: author.slice(0, 100),
              content: content.slice(0, 5000),
              email: email.slice(0, 254),
              images: [],
              product: { external_id: productId, integration_key: "shopify" },
              rating,
              review_type: "review",
              title: text("title").slice(0, 150) || null,
            },
            type: "review",
          },
        }),
        headers: { accept: "application/vnd.api+json", "content-type": "application/vnd.api+json", revision: KLAVIYO_REVISION },
        method: "POST",
      });
      if (!response.ok) {
        const message = await refusalMessage(response);
        console.warn("Klaviyo refused the review", response.status, message);
        return setStatus({ message, state: "error" });
      }
      identifyKlaviyo(email);
      form.reset();
      setRating(0);
      setStatus({ state: "sent" });
    } catch (error) {
      // fetch only throws when the request never got an answer: blocked by an extension, or offline.
      setStatus({ message: navigator.onLine === false ? `You’re offline. ${TRY_AGAIN}` : BLOCKED, state: "error" });
      console.warn("Review request failed", error);
    }
  }

  if (status.state === "sent") {
    return (
      <div className="nwg-review-form nwg-review-form--sent" role="status">
        <p className="nwg-review-form__title">Thanks for your review!</p>
        <p>We’ve received it. It will show here once it’s published.</p>
      </div>
    );
  }

  if (!open) {
    return (
      <button className="nwg-review-form__open" onClick={() => setOpen(true)} type="button">
        Write a review
      </button>
    );
  }

  return (
    <form aria-labelledby={`${id}-title`} className="nwg-review-form" onSubmit={handleSubmit}>
      <p className="nwg-review-form__title" id={`${id}-title`}>Review the {productTitle}</p>

      <fieldset className="nwg-review-form__rating">
        <legend>Your rating</legend>
        <div className="nwg-review-form__stars">
          {RATING_LABELS.map((label, index) => {
            const value = index + 1;
            return (
              <label className={value <= rating ? "is-on" : undefined} key={value}>
                <input checked={rating === value} name="rating" onChange={() => setRating(value)} required type="radio" value={value} />
                <StarIcon />
                <span className="sr-only">{label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className="nwg-review-form__field">
        <span>Review title (optional)</span>
        <input maxLength={150} name="title" type="text" />
      </label>
      <label className="nwg-review-form__field">
        <span>Your review</span>
        <textarea maxLength={5000} name="review" required rows={5} />
      </label>
      <div className="nwg-review-form__row">
        <label className="nwg-review-form__field">
          <span>Name</span>
          <input autoComplete="name" maxLength={100} name="name" required />
        </label>
        <label className="nwg-review-form__field">
          <span>Email</span>
          <input autoCapitalize="off" autoComplete="email" maxLength={254} name="email" required type="email" />
        </label>
      </div>
      <p className="nwg-review-form__note">Only your first name and last initial are shown. Your email stays private.</p>

      <label aria-hidden="true" className="nwg-review-form__trap">
        Website
        <input autoComplete="off" name="website" tabIndex={-1} />
      </label>
      <div className="nwg-review-form__actions">
        <button className="nwg-review-form__submit" disabled={status.state === "sending"} type="submit">
          {status.state === "sending" ? "Sending…" : "Submit review"}
        </button>
        <button className="nwg-review-form__cancel" onClick={() => { setOpen(false); setStatus({ state: "idle" }); }} type="button">
          Cancel
        </button>
      </div>
      {status.state === "blocked" ? (
        <p className="nwg-review-form__notice" role="status">Reviews can’t be sent from a local build.</p>
      ) : status.state === "error" ? (
        <p className="nwg-review-form__notice" role="alert">{status.message}</p>
      ) : null}
    </form>
  );
}
