"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { KLAVIYO_COMPANY_ID, KLAVIYO_REVISION } from "@/lib/klaviyo";

/** Klaviyo "Email List" (single opt-in): the newsletter list the welcome flow starts from. */
const NEWSLETTER_LIST_ID = "XKnN7S";
const SUBSCRIBE = `https://a.klaviyo.com/client/subscriptions?company_id=${KLAVIYO_COMPANY_ID}`;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TRY_AGAIN = "That didn’t go through. Please try again, or email info@northwestern.golf.";
const BLOCKED = "Your browser or an ad blocker stopped the signup. Turn it off for this site and try again.";

/** Only Vercel deployments (www and dev.northwestern.golf) subscribe; local builds never do. */
const submissionEnabled = Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);

type Status = { state: "idle" | "sending" | "done" | "local" } | { message: string; state: "error" };

/**
 * Footer newsletter signup. The browser subscribes the email straight to Klaviyo's
 * client API (no secret key), with email marketing consent and the source "Footer signup".
 */
export function NewsletterSignup() {
  const [status, setStatus] = useState<Status>({ state: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.state === "sending") return;
    const form = event.currentTarget;
    const data = new FormData(form);
    // Bots fill every field; people never see this one.
    if (String(data.get("website") ?? "")) return setStatus({ state: "done" });
    const email = String(data.get("email") ?? "").trim();
    if (!EMAIL.test(email)) return setStatus({ message: "Enter a valid email address.", state: "error" });
    if (!submissionEnabled) return setStatus({ state: "local" });

    setStatus({ state: "sending" });
    try {
      const response = await fetch(SUBSCRIBE, {
        body: JSON.stringify({
          data: {
            attributes: {
              custom_source: "Footer signup",
              profile: {
                data: {
                  attributes: { email: email.slice(0, 254), subscriptions: { email: { marketing: { consent: "SUBSCRIBED" } } } },
                  type: "profile",
                },
              },
            },
            relationships: { list: { data: { id: NEWSLETTER_LIST_ID, type: "list" } } },
            type: "subscription",
          },
        }),
        headers: { accept: "application/vnd.api+json", "content-type": "application/vnd.api+json", revision: KLAVIYO_REVISION },
        method: "POST",
      });
      if (!response.ok) {
        console.warn("Klaviyo refused the signup", response.status, await response.text().catch(() => ""));
        return setStatus({ message: TRY_AGAIN, state: "error" });
      }
      form.reset();
      setStatus({ state: "done" });
    } catch (error) {
      console.warn("Newsletter signup failed", error);
      setStatus({ message: navigator.onLine === false ? `You’re offline. ${TRY_AGAIN}` : BLOCKED, state: "error" });
    }
  }

  return (
    <section aria-labelledby="newsletter-heading" className="newsletter-signup">
      <div className="newsletter-signup__inner">
        <div className="newsletter-signup__copy">
          <h2 className="newsletter-signup__heading" id="newsletter-heading">Stay in the game with Northwestern</h2>
          <p>New sets, John Daly news and special offers. No spam, unsubscribe anytime.</p>
        </div>
        <div className="newsletter-signup__action">
          {status.state === "done" ? (
            <p className="newsletter-signup__done" role="status">You’re on the list. Grip it and rip it.</p>
          ) : (
            <form className="newsletter-signup__form" noValidate onSubmit={handleSubmit}>
              <label className="sr-only" htmlFor="newsletter-email">Email address</label>
              <input autoCapitalize="off" autoComplete="email" id="newsletter-email" maxLength={254} name="email" placeholder="your-email@example.com" required type="email" />
              <label aria-hidden="true" className="newsletter-signup__trap">
                Website
                <input autoComplete="off" name="website" tabIndex={-1} />
              </label>
              <button disabled={status.state === "sending"} type="submit">{status.state === "sending" ? "Joining…" : "Join"}</button>
            </form>
          )}
          <p aria-live="polite" className="newsletter-signup__status">
            {status.state === "error" ? status.message : status.state === "local" ? "Signups can’t be sent from a local build." : null}
          </p>
          {status.state === "done" ? null : (
            <p className="newsletter-signup__legal">
              By joining you agree to receive marketing emails. See our <Link href="/policies/privacy-policy">privacy policy</Link>.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
