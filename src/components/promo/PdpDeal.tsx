"use client";

import { useState } from "react";
import { useActivePromo } from "@/components/promo/Countdown";
import type { PromoBar } from "@/config/promo";

const ENDS = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "America/New_York", weekday: "short" });

/**
 * Promo strip under the price: the event name and end date, then the perk (such as
 * free shipping) with a one-tap copy of its checkout code. The savings themselves
 * sit in the price row, so they aren't repeated here.
 */
export function PdpDeal({ promos }: { promos: PromoBar[] }) {
  const { endsAt, promo } = useActivePromo(promos);
  const [copied, setCopied] = useState(false);
  if (!promo) return null;

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked (some in-app browsers): the code is on screen to type.
    }
  }

  return (
    <div className="nwg-pdp-deal">
      <p className="nwg-pdp-deal__head">
        <span className="nwg-pdp-deal__tag">{promo.label}</span>
        {endsAt ? <span className="nwg-pdp-deal__ends">Ends {ENDS.format(endsAt)}</span> : null}
      </p>
      <div className="nwg-pdp-deal__body">
        <span className="nwg-pdp-deal__perk">{promo.perk ?? promo.offer}</span>
        {promo.code ? (
          <button className="nwg-pdp-deal__code" onClick={() => copyCode(promo.code!)} type="button">
            <span className="nwg-pdp-deal__code-value">{promo.code}</span>
            <span aria-live="polite" className="nwg-pdp-deal__code-action">{copied ? "Copied" : "Copy code"}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
