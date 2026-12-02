import type { Metadata } from "next";
import { jsonLdScript, openGraphBase, siteJsonLd } from "@/lib/seo";
import Image from "next/image";
import { ClubSlider, type ClubSlide } from "@/components/content/ClubSlider";
import { SetCards } from "@/components/content/SetCards";
import { getSignatureSets } from "@/lib/signature-sets";
import Link from "next/link";
import { formatMoney } from "@/components/commerce/Money";
import { FeatureSplit } from "@/components/content/FeatureSplit";
import { Hero } from "@/components/content/Hero";
import { HomeFaq } from "@/components/content/HomeFaq";
import { ImageOverlay } from "@/components/content/ImageOverlay";
import { ProofPoints } from "@/components/content/ProofPoints";
import { Testimonials } from "@/components/content/Testimonials";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/config/seo-keywords";
import { homepageContent } from "@/config/site";
import { isProductPurchasable } from "@/lib/preorder";
import { getCollection, getProducts, type Product } from "@/lib/shopify";
import "./home.css";


export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { ...openGraphBase, description: HOME_DESCRIPTION, title: HOME_TITLE, url: "/" },
};

async function getFeaturedProducts(): Promise<Product[]> {
  const { collection, limit } = homepageContent.featured;
  try {
    const featured = await getCollection(collection, { first: limit });
    const products = featured?.products.length ? featured.products : await getProducts({ first: limit, sortKey: "BEST_SELLING" });
    // Lowest price first.
    return [...products].sort(
      (a, b) => Number(a.priceRange.minVariantPrice.amount) - Number(b.priceRange.minVariantPrice.amount),
    );
  } catch {
    return [];
  }
}

/** Tags that describe audience or channel rather than the club itself. */
const NON_CATEGORY_TAGS = new Set(["men", "women", "senior", "seniors", "retail", "wholesale"]);
const SERIES = ["Talon SS", "Thunderbird"];

/** "Thunderbird · Irons" from tags like ["Irons", "Men", "Thunderbird"]. */
function clubEyebrow(tags: string[]) {
  const series = SERIES.find((name) => tags.some((tag) => tag.toLowerCase() === name.toLowerCase()));
  const category = tags.find(
    (tag) => !NON_CATEGORY_TAGS.has(tag.toLowerCase()) && !SERIES.some((name) => name.toLowerCase() === tag.toLowerCase()),
  );
  return [series, category].filter(Boolean).join(" · ") || undefined;
}

function toSlide(product: Product): ClubSlide {
  const image = product.featuredImage ?? product.images[0];
  const price = product.priceRange.minVariantPrice;
  const compareAt = product.compareAtPriceRange.maxVariantPrice;
  const priceVaries = Number(product.priceRange.maxVariantPrice.amount) > Number(price.amount);
  return {
    compareAtPrice: Number(compareAt.amount) > Number(price.amount) ? formatMoney(compareAt) : undefined,
    eyebrow: clubEyebrow(product.tags),
    handle: product.handle,
    image: image
      ? { alt: image.altText || product.title, height: image.height ?? 1000, url: image.url, width: image.width ?? 1000 }
      : undefined,
    price: `${priceVaries ? "From " : ""}${formatMoney(price)}`,
    soldOut: !isProductPurchasable(product),
    title: product.title,
  };
}

export default async function Home() {
  const [sets, products] = await Promise.all([getSignatureSets(), getFeaturedProducts()]);
  const { featured, partnership } = homepageContent;

  return (
    <div className="home-page">
      <script dangerouslySetInnerHTML={jsonLdScript(siteJsonLd)} type="application/ld+json" />
      <Hero />
      {sets.length ? (
        // Same cards as the John Daly page: smallest junior first, then Men's.
        <section aria-label={featured.heading} className="club-row club-row--sets">
          <div className="club-row__header">
            <h2 className="club-row__heading">{featured.heading}</h2>
            <Link className="club-row__all" href={featured.href}>{featured.linkLabel}</Link>
          </div>
          <SetCards list={{ id: "homepage-sets", name: "Homepage Sets" }} sets={sets} />
        </section>
      ) : products.length ? (
        <ClubSlider heading={featured.heading} href={featured.href} linkLabel={featured.linkLabel} slides={products.map(toSlide)} />
      ) : null}
      <ImageOverlay
        buttonLabel={partnership.buttonLabel}
        className="image-banner--partnership"
        href={partnership.href}
        image={partnership.image}
        imageSize={partnership.imageSize}
        mobileImage={partnership.mobileImage}
        mobileImageSize={partnership.mobileImageSize}
      >
        <div className="image-banner__intro">
          <Image alt={partnership.logoAlt} className="image-banner__logo" height={366} sizes="(max-width: 749px) 80vw, 420px" src={partnership.logo} width={2502} />
          {/* One line per beat: "Grip It." / "Rip It." / "Afford It." (last one accented). */}
          <h2 className="partnership__headline">
            {partnership.heading.split(/(?<=\.)\s+/).map((line, index, lines) => (
              <span className={index === lines.length - 1 ? "is-accent" : undefined} key={line}>{line}</span>
            ))}
          </h2>
          <p className="partnership__body">{partnership.body}</p>
        </div>
      </ImageOverlay>
      <ProofPoints />
      <FeatureSplit />
      <Testimonials />
      <HomeFaq />
    </div>
  );
}
