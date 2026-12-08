"use client";

import { type RefObject, useEffect } from "react";

/**
 * Muted autoplay that waits for the video to come near the screen. The
 * <video> carries preload="none" and no autoPlay attribute, so nothing past
 * the poster downloads until the visitor scrolls toward it (a 3MB film no
 * longer competes with the product photo on load). Pauses when it leaves
 * the screen; `userPaused` keeps a video the visitor paused from restarting.
 * The poster is set from here too, once the video is within a screen or so,
 * so it stays off the first page load.
 */
export function usePlayWhenVisible(ref: RefObject<HTMLVideoElement | null>, poster?: string, userPaused?: RefObject<boolean>) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !poster) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.poster = poster;
        observer.disconnect();
      },
      { rootMargin: "1000px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, poster]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.muted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!userPaused?.current) element.play().catch(() => undefined);
        } else if (!element.paused) {
          element.pause();
        }
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, userPaused]);
}
