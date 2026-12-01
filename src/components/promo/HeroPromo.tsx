"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useActivePromo } from "@/components/promo/Countdown";
import type { PromoBar } from "@/config/promo";

/**
 * Launch Event panel over the homepage video. Falls back to the regular hero
 * copy (`children`) once the last event ends. No countdown clock.
 */
export function HeroPromo({ children, promos }: { children: ReactNode; promos: PromoBar[] }) {
  const { promo } = useActivePromo(promos);
  if (!promo) return children;

  return (
    <div className="hero-promo">
      {/* The H1 carries the page topic (the sets); the big Launch Event line is display text. */}
      <h1 className="hero-promo__eyebrow">{promo.hero.eyebrow}</h1>
      <p className="hero-promo__title">
        {promo.label}{" "}
        <span className="hero-promo__offer">{promo.offer}</span>
      </p>
      <p className="hero-promo__note">{promo.hero.note}</p>
      <Link className="hero-promo__cta" href={promo.cta.href}>
        {promo.hero.cta}
        <svg aria-hidden="true" height="12" viewBox="0 0 18 10" width="18">
          <path d="M0 5h16M12 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </Link>
    </div>
  );
}
