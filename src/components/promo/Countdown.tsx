"use client";

import { useEffect, useState } from "react";
import type { PromoBar } from "@/config/promo";

const UNITS = [
  { long: "Days", ms: 86_400_000, short: "days" },
  { long: "Hours", ms: 3_600_000, short: "hrs" },
  { long: "Minutes", ms: 60_000, short: "min" },
  { long: "Seconds", ms: 1_000, short: "sec" },
] as const;

/**
 * The promo event running now (first whose end is still ahead) and the milliseconds
 * left on it. Before mount (server and first paint) it's the first event with
 * `remaining` null; `promo` is null once every event has ended.
 */
export function useActivePromo(promos: PromoBar[]) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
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

/** Boxed DD:HH:MM:SS clock. Shows "--" before mount so the layout never jumps. */
export function Countdown({ labels = "short", remaining }: { labels?: "long" | "short"; remaining: number | null }) {
  const parts = UNITS.map((unit, index) => {
    // Whole units left after the larger units above are taken out.
    const larger = index ? UNITS[index - 1].ms : Infinity;
    const value = Math.floor(((remaining ?? 0) % larger) / unit.ms);
    return { name: unit[labels], value: remaining === null ? "--" : String(value).padStart(2, "0") };
  });
  return (
    <span aria-hidden="true" className="promo-clock">
      {parts.map((part, index) => (
        <span className="promo-clock__group" key={part.name}>
          {index ? <span className="promo-clock__colon">:</span> : null}
          <span className="promo-clock__unit">
            <span className="promo-clock__digits">{part.value}</span>
            <span className="promo-clock__name">{part.name}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

export function endsLabel(endsAt: number) {
  return new Date(endsAt).toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "long",
    timeZone: "America/Chicago",
    timeZoneName: "short",
  });
}
