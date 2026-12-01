import { createHash, randomUUID } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { META_PIXEL_ID, META_SERVER_EVENTS } from "@/lib/meta-pixel";

/**
 * Meta Conversions API: the server copy of the browser pixel's PageView, ViewContent
 * and AddToCart (same event ID, so Meta de-duplicates them). Sends only when
 * META_CAPI_TOKEN is set (production); otherwise it accepts and drops the event.
 * Set META_CAPI_TEST_CODE to route events to Events Manager → Test events.
 */

const GRAPH_VERSION = "v23.0";
const VISITOR_COOKIE = "nwg_vid";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const ALLOWED_HOSTS = /(^|\.)northwestern\.golf$|^localhost$/;

type Payload = { event?: unknown; eventId?: unknown; params?: unknown; url?: unknown };

const sha256 = (value: string) => createHash("sha256").update(value.trim().toLowerCase()).digest("hex");

/** Copies only the custom_data fields Meta defines, with sane types. */
function customData(params: unknown) {
  if (!params || typeof params !== "object") return undefined;
  const source = params as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  if (Array.isArray(source.content_ids)) data.content_ids = source.content_ids.filter((id) => typeof id === "string").slice(0, 20);
  if (typeof source.content_name === "string") data.content_name = source.content_name.slice(0, 200);
  if (source.content_type === "product") data.content_type = "product";
  if (Array.isArray(source.contents)) {
    data.contents = source.contents.slice(0, 20).flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const { id, item_price, quantity } = item as Record<string, unknown>;
      if (typeof id !== "string") return [];
      return [{ id, ...(typeof item_price === "number" ? { item_price } : {}), quantity: typeof quantity === "number" ? quantity : 1 }];
    });
  }
  if (typeof source.currency === "string" && /^[A-Z]{3}$/.test(source.currency)) data.currency = source.currency;
  if (typeof source.value === "number" && Number.isFinite(source.value)) data.value = source.value;
  return Object.keys(data).length ? data : undefined;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (!ALLOWED_HOSTS.test(new URL(origin).hostname)) return new Response(null, { status: 403 });
    } catch {
      return new Response(null, { status: 403 });
    }
  }

  let payload: Payload;
  try {
    payload = (await request.json()) as Payload;
  } catch {
    return new Response(null, { status: 400 });
  }

  const event = payload.event;
  const eventId = payload.eventId;
  if (typeof event !== "string" || !(META_SERVER_EVENTS as readonly string[]).includes(event)) return new Response(null, { status: 400 });
  if (typeof eventId !== "string" || !/^[\w-]{8,64}$/.test(eventId)) return new Response(null, { status: 400 });

  let url: URL | null = null;
  try {
    url = typeof payload.url === "string" ? new URL(payload.url) : null;
  } catch {
    url = null;
  }
  if (!url || !ALLOWED_HOSTS.test(url.hostname)) return new Response(null, { status: 400 });

  // A first-party visitor ID, hashed, as external_id: lets Meta tie this browser's events together.
  let visitorId = request.cookies.get(VISITOR_COOKIE)?.value;
  const newVisitor = !visitorId || !/^[\w-]{8,64}$/.test(visitorId);
  if (newVisitor) visitorId = randomUUID();

  const fbp = request.cookies.get("_fbp")?.value;
  let fbc = request.cookies.get("_fbc")?.value;
  // First hit from an ad can arrive before the pixel has written _fbc: build it from fbclid.
  const fbclid = url.searchParams.get("fbclid");
  if (!fbc && fbclid) fbc = `fb.1.${Date.now()}.${fbclid}`;

  const token = process.env.META_CAPI_TOKEN;
  if (token) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || undefined;
    const body = {
      data: [
        {
          action_source: "website",
          custom_data: customData(payload.params),
          event_id: eventId,
          event_name: event,
          event_source_url: url.toString(),
          event_time: Math.floor(Date.now() / 1000),
          user_data: {
            client_ip_address: ip,
            client_user_agent: request.headers.get("user-agent") ?? undefined,
            external_id: [sha256(visitorId!)],
            ...(fbc ? { fbc } : {}),
            ...(fbp ? { fbp } : {}),
          },
        },
      ],
      ...(process.env.META_CAPI_TEST_CODE ? { test_event_code: process.env.META_CAPI_TEST_CODE } : {}),
    };
    after(async () => {
      try {
        const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
          body: JSON.stringify(body),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
        // One line per event either way, so Vercel's runtime logs show what Meta answered
        // (events_received on success, the Graph error otherwise).
        const reply = (await response.text()).slice(0, 300);
        if (response.ok) console.info("Meta CAPI ok", event, reply);
        else console.error("Meta CAPI", response.status, event, reply);
      } catch (error) {
        console.error("Meta CAPI request failed", error);
      }
    });
  }

  const response = new Response(null, { status: 204 });
  if (newVisitor) {
    const secure = request.nextUrl.protocol === "https:" ? "; Secure" : "";
    response.headers.append("set-cookie", `${VISITOR_COOKIE}=${visitorId}; Max-Age=${ONE_YEAR_SECONDS}; Path=/; SameSite=Lax; HttpOnly${secure}`);
  }
  return response;
}
