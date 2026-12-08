"use client";

import { useRef } from "react";
import type { PdpVideo } from "@/lib/product-content";
import { usePlayWhenVisible } from "./usePlayWhenVisible";

/** Muted looping background video (React does not serialize `muted` during SSR). */
export function AutoplayVideo({ className, video }: { className?: string; video: PdpVideo }) {
  const ref = useRef<HTMLVideoElement>(null);

  usePlayWhenVisible(ref, video.poster);

  return (
    <video className={className} loop muted playsInline preload="none" ref={ref}>
      {video.sources.map((source) => (
        <source key={source.src} media={source.media} src={source.src} type={source.type} />
      ))}
    </video>
  );
}
