"use client";

import { useState } from "react";
import type { Review } from "@/lib/klaviyo-reviews";
import { StarIcon } from "./icons";

const INITIAL_VISIBLE = 5;

// Fixed zone so the server and the browser print the same date.
const dates = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });

/** Long reviews open at about three lines, with "Read more". */
const CLAMP_CHARS = 260;

function ReviewBody({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > CLAMP_CHARS;
  return (
    <div className={`nwg-review__text${long && !open ? " is-clamped" : ""}`}>
      {text.split(/\n{2,}/).map((paragraph, index) => (
        <p className="nwg-review__body" key={index}>{paragraph}</p>
      ))}
      {long ? (
        <button className="nwg-review__more" onClick={() => setOpen((value) => !value)} type="button">
          {open ? "Show less" : "Read more"}
        </button>
      ) : null}
    </div>
  );
}

/** The reviews themselves, newest first; long lists open with "Show all". */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? reviews : reviews.slice(0, INITIAL_VISIBLE);

  return (
    <>
      <ul className="nwg-reviews__list">
        {visible.map((review) => (
          <li className="nwg-review" key={review.id}>
            <div className="nwg-review__meta">
              <p className="nwg-review__author">{review.author}</p>
              {review.verified ? (
                <p className="nwg-review__verified">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.2 14.2-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7Z" />
                  </svg>
                  Verified buyer
                </p>
              ) : null}
            </div>

            <div className="nwg-review__content">
              <div className="nwg-review__heading">
                <span aria-hidden="true" className="nwg-reviews__stars nwg-reviews__stars--md">
                  {Array.from({ length: 5 }, (_, index) => (
                    <StarIcon className={index < review.rating ? "is-filled" : undefined} key={index} />
                  ))}
                </span>
                <span className="sr-only">Rated {review.rating} out of 5</span>
                {review.title ? <h3 className="nwg-review__title">{review.title}</h3> : null}
              </div>
              <ReviewBody text={review.body} />
              {review.reply ? (
                <div className="nwg-review__reply">
                  <p className="nwg-review__reply-label">Response from Northwestern Golf</p>
                  <p>{review.reply}</p>
                </div>
              ) : null}
            </div>

            {review.createdAt ? (
              <time className="nwg-review__date" dateTime={review.createdAt}>
                {dates.format(new Date(review.createdAt))}
              </time>
            ) : null}
          </li>
        ))}
      </ul>

      {reviews.length > INITIAL_VISIBLE ? (
        <button className="nwg-reviews__more" onClick={() => setExpanded((value) => !value)} type="button">
          {expanded ? "Show fewer reviews" : `Show all ${reviews.length} reviews`}
        </button>
      ) : null}
    </>
  );
}
