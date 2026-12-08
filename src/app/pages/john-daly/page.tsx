import type { Metadata } from "next";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { SetCards } from "@/components/content/SetCards";
import { LOGO_LIGHT_URL } from "@/components/layout/Logo";
import { getSignatureSets } from "@/lib/signature-sets";
import { metadataTitle, openGraphBase } from "@/lib/seo";
import "./john-daly.css";

const description =
  "John Daly golf clubs from Northwestern Golf: the two-time major champion's Signature Sets for men and juniors. Grip it. Rip it. Afford it.";

export const metadata: Metadata = {
  title: metadataTitle("John Daly Golf Clubs & Signature Sets"),
  description,
  alternates: { canonical: "/pages/john-daly" },
  openGraph: { ...openGraphBase, description, title: "John Daly × Northwestern Golf", url: "/pages/john-daly" },
};

const STATS = [
  { label: "Major championships", text: "1991 PGA Championship and 1995 Open Championship", value: "2" },
  { label: "PGA Tour wins", text: "Plus a PGA Tour Champions title in 2017", value: "5" },
  { label: "Yards, on average", text: "First player to average over 300 yards off the tee for a season", value: "300+" },
  { label: "Distance titles", text: "Seasons he led the PGA Tour in driving distance", value: "11×" },
];

const MILESTONES = [
  { label: "PGA Championship", text: "Ninth alternate to major champion at Crooked Stick, Indiana, in his rookie season.", year: "1991" },
  { label: "The Open Championship", text: "Claret Jug at St Andrews, after a four-hole playoff with Costantino Rocca.", year: "1995" },
  { label: "The 300 club", text: "The first PGA Tour player to average more than 300 yards off the tee over a season.", year: "1997" },
  { label: "PGA Tour Champions", text: "Won the Insperity Invitational for his first senior title.", year: "2017" },
];

export default async function JohnDalyPage() {
  const sets = await getSignatureSets();

  return (
    <article className="jd">
      {/* Hero: full-bleed swing at Doral, headline over the sky and lake. */}
      <section className="jd-hero">
        <HeroImage />
        <div className="jd-hero__content">
          {/* Same lockup as the header (white versions): Northwestern × John Daly caricature. */}
          <p aria-label="Northwestern Golf × John Daly" className="jd-hero__lockup">
            <Image alt="" className="jd-hero__lockup-wordmark" height={28} sizes="240px" src={LOGO_LIGHT_URL} width={220} />
            <img alt="" className="jd-hero__lockup-x" height={100} src="/images/brush-x.svg" width={100} />
            <Image alt="" className="jd-hero__lockup-daly" height={254} sizes="64px" src="/images/daly/jd-caricature-white-sm.png" width={200} />
          </p>
          <h1 className="jd-hero__headline">
            <span className="jd-sr">John Daly: </span>
            <span>Grip It.</span>
            <span>Rip It.</span>
          </h1>
          <span aria-hidden="true" className="jd-signature jd-hero__signature" />
          <p className="jd-hero__body">
            Two-time major champion. The longest hitter of his generation. Golf’s favorite everyman has put his name on a set
            of clubs anyone can afford.
          </p>
          <div className="jd-hero__actions">
            <Link className="jd-button" href="#sets">Shop the sets</Link>
            <Link className="jd-button jd-button--ghost" href="#story">His story</Link>
          </div>
        </div>
      </section>

      {/* Career numbers on graphite. */}
      <section aria-label="John Daly by the numbers" className="jd-stats">
        <ul className="jd-stats__list">
          {STATS.map((stat) => (
            <li className="jd-stats__item" key={stat.label}>
              <p className="jd-stats__value">{stat.value}</p>
              <h2 className="jd-stats__label">{stat.label}</h2>
              <p className="jd-stats__text">{stat.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Career timeline in the brand orange and blue. */}
      <section className="jd-timeline" id="story">
        <div className="jd-timeline__inner">
          <div className="jd-timeline__intro">
            <p className="jd-eyebrow">The career</p>
            <h2 className="jd-heading">Long John, by the years</h2>
            <Image
              alt=""
              aria-hidden="true"
              className="jd-timeline__caricature"
              height={811}
              sizes="(max-width: 899px) 120px, 180px"
              src="/images/daly/jd-caricature.png"
              width={640}
            />
          </div>
          <ol className="jd-timeline__list">
            {MILESTONES.map((milestone) => (
              <li className="jd-timeline__item" key={milestone.year}>
                <p className="jd-timeline__year">{milestone.year}</p>
                <div>
                  <h3 className="jd-timeline__label">{milestone.label}</h3>
                  <p className="jd-timeline__text">{milestone.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* The partnership: signature driver, dark split. */}
      <section className="jd-signature-split">
        <div className="jd-signature-split__inner">
          <div className="jd-signature-split__media">
            <Image
              alt="John Daly holding the Junior Signature driver, his signature on the sole"
              className="jd-signature-split__image"
              fill
              sizes="(max-width: 899px) 100vw, 45vw"
              src="/images/daly/jd-junior-driver.jpg"
              style={{ objectPosition: "50% 40%" }}
            />
          </div>
          <div className="jd-signature-split__copy">
            <Image
              alt=""
              aria-hidden="true"
              className="jd-signature-split__caricature"
              height={760}
              sizes="88px"
              src="/images/daly/jd-caricature-filled.png"
              width={600}
            />
            <p className="jd-eyebrow">The Signature Sets</p>
            <h2 className="jd-heading jd-signature-split__heading">
              His name on every club
              <span aria-hidden="true" className="jd-signature jd-signature-split__tag" />
            </h2>
            <p>
              Daly has always played golf for everybody. No pretense, just a big swing and a good time. His Signature Sets are
              built the same way: a complete, matched set engineered by Northwestern, with a stand bag and headcovers, and
              priced so anyone can tee it up.
            </p>
            <ul className="jd-specs">
              <li>Complete matched set, ready to play</li>
              <li>Stand bag and headcovers included</li>
              <li>Junior 5-8, Junior 9-12 and Men’s</li>
            </ul>
            <Link className="jd-button" href="#sets">Find your set</Link>
          </div>
        </div>
      </section>

      {/* The three sets, live from Shopify. */}
      {sets.length ? (
        <section className="jd-sets" id="sets">
          <div className="jd-sets__intro">
            <p className="jd-eyebrow">Shop</p>
            <h2 className="jd-heading">Pick your set</h2>
          </div>
          <SetCards list={{ id: "john-daly-sets", name: "John Daly Page Sets" }} sets={sets} />
        </section>
      ) : null}

      {/* Photo mosaic from the shoots. */}
      <section aria-label="John Daly with Northwestern Golf" className="jd-gallery">
        <div className="jd-gallery__item">
          <Image alt="Junior Signature Set stand bag with the Daly caricature and signature" fill sizes="(max-width: 699px) 100vw, 33vw" src="/images/daly/jd-gallery-left.jpg" />
        </div>
        <div className="jd-gallery__item">
          <Image alt="John Daly holding his Signature driver" fill sizes="(max-width: 699px) 100vw, 33vw" src="/images/daly/jd-portrait-driver.jpg" />
        </div>
        <div className="jd-gallery__item">
          <Image alt="Junior Signature Set clubs lined up beside the bag on the course" fill sizes="(max-width: 699px) 100vw, 33vw" src="/images/daly/jd-gallery-right.jpg" style={{ objectPosition: "75% 60%" }} />
        </div>
      </section>

      {/* Closing call to action. */}
      <section className="jd-closer">
        <p className="jd-closer__headline">
          <span>Grip It.</span>
          <span>Rip It.</span>
          <span className="is-accent">Afford It.</span>
        </p>
        <Link className="jd-button" href="#sets">Shop the Signature Sets</Link>
      </section>
    </article>
  );
}

/**
 * Hero photo with art direction: desktop gets the course widened on the left
 * (Photoshop Generative Fill) so John and his bag sit clear of the headline;
 * phones keep the original frame.
 */
function HeroImage() {
  const common = { alt: "John Daly at the top of his backswing at Doral, with his Signature Set bag", fetchPriority: "high" as const, fill: true, loading: "eager" as const, sizes: "100vw" };
  const {
    props: { srcSet: desktop },
  } = getImageProps({ ...common, src: "/images/daly/jd-hero-doral-wide.jpg" });
  const {
    props: { srcSet: mobile, ...rest },
  } = getImageProps({ ...common, src: "/images/daly/jd-hero.jpg" });
  return (
    <picture>
      <source media="(min-width: 1000px)" srcSet={desktop} />
      <source srcSet={mobile} />
      <img {...rest} alt={common.alt} className="jd-hero__image" />
    </picture>
  );
}
