import { identifyKlaviyo, KLAVIYO_COMPANY_ID, KLAVIYO_REVISION } from "@/lib/klaviyo";

/** Klaviyo "Email List" (single opt-in): the newsletter list the welcome flow starts from. */
export const NEWSLETTER_LIST_ID = "XKnN7S";

const SUBSCRIBE = `https://a.klaviyo.com/client/subscriptions?company_id=${KLAVIYO_COMPANY_ID}`;

/** Only Vercel deployments (www and dev.northwestern.golf) subscribe; local builds never do. */
export const subscriptionsEnabled = Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);

/**
 * Subscribes an email to the newsletter with email marketing consent, straight from the
 * browser: Klaviyo's client API needs no secret key and blocks server-side calls.
 * Resolves to Klaviyo's response (202 when accepted); throws when the request is blocked.
 * An accepted signup also identifies the visitor to klaviyo.js.
 */
export async function subscribeToNewsletter(email: string, source: string) {
  const response = await fetch(SUBSCRIBE, {
    body: JSON.stringify({
      data: {
        attributes: {
          custom_source: source,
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
  if (response.ok) identifyKlaviyo(email);
  return response;
}
