"use client";

import { useActivePromo } from "@/components/promo/Countdown";
import type { PromoBar } from "@/config/promo";

/**
 * Launch Event strip under the product price: event name and the dollar savings on
 * the left, the percent off as a big badge on the right. No countdown clock.
 * Shown only while the product is on sale and an event is running.
 */
export function PdpDeal({ percentOff, promos, savings }: { percentOff: number; promos: PromoBar[]; savings: string }) {
  const { promo } = useActivePromo(promos);
  if (!promo) return null;

  return (
    <p className="nwg-pdp-deal">
      <span className="nwg-pdp-deal__text">
        <span className="nwg-pdp-deal__tag">{promo.label}</span>
        <span className="nwg-pdp-deal__offer">You save {savings} on this set</span>
        {promo.perk ? <span className="nwg-pdp-deal__perk">{promo.perk}</span> : null}
      </span>
      <span className="nwg-pdp-deal__badge">
        <strong>{percentOff}%</strong> off
      </span>
    </p>
  );
}
