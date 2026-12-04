"use client";

import { useEffect, useState } from "react";
import type { PromoBar } from "@/config/promo";

/**
 * The promo event running now (first whose end is still ahead) and the milliseconds
 * left on it. The site shows no countdown clock; this only switches events on time.
 * The server render already uses the current time, so an event that has ended never
 * appears, not even before the page's JavaScript runs. `promo` is null once every
 * event has ended.
 */
export function useActivePromo(promos: PromoBar[]) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  const promo = promos.find((candidate) => {
    const end = endOf(candidate);
    return end === null || end > now;
  });
  if (!promo) return { endsAt: null, promo: null, remaining: 0 };
  const endsAt = endOf(promo);
  return { endsAt, promo, remaining: endsAt === null ? null : endsAt - now };
}

function endOf(promo: PromoBar | undefined) {
  return promo?.endsAt ? Date.parse(promo.endsAt) : null;
}
