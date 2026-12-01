"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { trackMeta } from "@/lib/meta-pixel";

/** One PageView per page: the first load and every client-side navigation. */
export function MetaPixelPageViews() {
  const pathname = usePathname();
  const tracked = useRef<string | null>(null);
  useEffect(() => {
    if (tracked.current === pathname) return;
    tracked.current = pathname;
    trackMeta("PageView");
  }, [pathname]);
  return null;
}
