import Link from "next/link";
import { HeroPromo } from "@/components/promo/HeroPromo";
import { promoEvents } from "@/config/promo";
import { homepageContent } from "@/config/site";
import { HeroVideo } from "./HeroVideo";

/** Matches the `max-width: 749px` hero breakpoint in home.css. */
const MOBILE_MAX_WIDTH = 749;

export function Hero() {
  const { buttonLabel, eyebrow, heading, href, poster, video } = homepageContent.hero;
  // The promo hero is short on phones (wider than tall), so it takes the landscape cut there.
  const promo = promoEvents.length > 0;
  const mobilePoster = promo ? poster.mobileLandscape : poster.mobile;
  const mobileVideo = promo ? video.mobileLandscape : video.mobile;

  return (
    <section className={`home-hero${promoEvents.length ? " home-hero--promo" : ""}`}>
      {/* Posters are pre-encoded WebP (first video frame), served as static
          files so the LCP never waits on the image optimizer. */}
      <picture>
        <source media={`(max-width: ${MOBILE_MAX_WIDTH}px)`} srcSet={mobilePoster.src} type="image/webp" />
        <img
          alt=""
          className="home-hero__poster"
          decoding="async"
          fetchPriority="high"
          height={poster.desktop.height}
          loading="eager"
          src={poster.desktop.src}
          width={poster.desktop.width}
        />
      </picture>
      <HeroVideo mobileMaxWidth={MOBILE_MAX_WIDTH} mobileSrc={mobileVideo} src={video.desktop} />
      <div className="home-hero__content">
        {promoEvents.length > 0 ? (
          <HeroPromo promos={promoEvents}>
            <h1 className="home-hero__eyebrow">{eyebrow}</h1>
            <p className="home-hero__heading">{heading}</p>
            <Link className="home-hero__button" href={href}>{buttonLabel}</Link>
          </HeroPromo>
        ) : (
          <>
            {/* The H1 names the page topic; the big display line is a paragraph. */}
            <h1 className="home-hero__eyebrow">{eyebrow}</h1>
            <p className="home-hero__heading">{heading}</p>
            <Link className="home-hero__button" href={href}>{buttonLabel}</Link>
          </>
        )}
      </div>
    </section>
  );
}
