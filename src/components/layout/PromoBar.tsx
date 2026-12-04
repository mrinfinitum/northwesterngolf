"use client";

import Link from "next/link";
import { useActivePromo } from "@/components/promo/Countdown";
import type { PromoBar as PromoBarContent } from "@/config/promo";

/** Between promos the bar stays, with what's true of every set. */
function StandingBar() {
  return (
    <p className="promo-bar promo-bar--standing">
      <span>30-day returns</span>
      <span aria-hidden="true" className="promo-bar__dot">·</span>
      <span>1-year warranty<span className="promo-bar__wide"> on every set</span></span>
    </p>
  );
}

export function PromoBar({ promos }: { promos: PromoBarContent[] }) {
  // No countdown anywhere on the site: the bar only names the offer.
  const { promo } = useActivePromo(promos);
  if (!promo) return <StandingBar />;

  return (
    <Link className="promo-bar" href={promo.cta.href}>
      <span className="promo-bar__headline">
        <span className="promo-bar__label">{promo.label}</span>
        <span className="promo-bar__offer">{promo.offer}</span>
        <span className="promo-bar__subline">{promo.subline}</span>
      </span>
      <span className="promo-bar__cta">
        {promo.cta.label}
        <svg aria-hidden="true" height="10" viewBox="0 0 18 10" width="14">
          <path d="M0 5h16M12 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </span>
    </Link>
  );
}
