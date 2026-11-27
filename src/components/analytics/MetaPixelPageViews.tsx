"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { trackMeta } from "@/lib/meta-pixel";

/** The init script tracks the first page view; this tracks client-side navigations. */
export function MetaPixelPageViews() {
  const pathname = usePathname();
  const tracked = useRef(pathname);
  useEffect(() => {
    if (tracked.current === pathname) return;
    tracked.current = pathname;
    trackMeta("PageView");
  }, [pathname]);
  return null;
}
