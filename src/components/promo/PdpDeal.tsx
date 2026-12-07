"use client";

import { useActivePromo } from "@/components/promo/Countdown";
import type { PromoBar } from "@/config/promo";

const ENDS = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "America/New_York", weekday: "short" });

/**
 * One line under the price while an event runs: its name and when the sale price
 * ends ("Launch Event · 20% off ends Wed, Dec 9"). The savings sit in the price row.
 */
export function PdpDeal({ percentOff, promos }: { percentOff: number; promos: PromoBar[] }) {
  const { endsAt, promo } = useActivePromo(promos);
  if (!promo) return null;

  return (
    <p className="nwg-pdp-deal">
      <span className="nwg-pdp-deal__tag">{promo.label}</span>
      <span>
        {percentOff}% off{endsAt ? ` ends ${ENDS.format(endsAt)}` : ""}
      </span>
    </p>
  );
}
