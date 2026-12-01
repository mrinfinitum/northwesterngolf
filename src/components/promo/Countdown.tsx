"use client";

import { useEffect, useState } from "react";
import type { PromoBar } from "@/config/promo";

/**
 * The promo event running now (first whose end is still ahead) and the milliseconds
 * left on it. The site shows no countdown clock; this only switches events on time. Before mount (server and first paint) it's the first event with
 * `remaining` null; `promo` is null once every event has ended.
 */
export function useActivePromo(promos: PromoBar[]) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (now === null) return { endsAt: endOf(promos[0]), promo: promos[0] ?? null, remaining: null };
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
