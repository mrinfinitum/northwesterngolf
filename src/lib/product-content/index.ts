import { PRODUCT_TEMPLATES } from "./templates";
import type { PdpSection, ProductPageContent, ProductPageTemplate } from "./types";

export type * from "./types";

/**
 * Live templates are per product (every product has its own Shopify template
 * with the same section layout). Products added later fall back to a generic
 * template built from the content every live template shares.
 */
const DEFAULT_SOURCE_HANDLE = "men-s-thunderbird-full-set";
// No marquees, social feed, press scroller or "Tradition, Reengineered" copy:
// the feature video leads (swap its source for the new product video).
const GENERIC_SECTION_TYPES = new Set<PdpSection["type"]>([
  "featureVideo",
  "faq",
  "relatedProducts",
  "reviews",
]);

/** Reviews sit right after the product story, above the FAQ, instead of at the very end. */
function reviewsBeforeFaq(sections: PdpSection[]): PdpSection[] {
  const reviews = sections.filter((section) => section.type === "reviews");
  const rest = sections.filter((section) => section.type !== "reviews");
  const faq = rest.findIndex((section) => section.type === "faq");
  return faq === -1 ? [...rest, ...reviews] : [...rest.slice(0, faq), ...reviews, ...rest.slice(faq)];
}

function buildDefaultTemplate(): ProductPageTemplate {
  const source = PRODUCT_TEMPLATES[DEFAULT_SOURCE_HANDLE];
  return {
    id: "default",
    info: {
      accordions: source.info.accordions.filter((item) => /SHIPPING/i.test(item.title)),
      govx: source.info.govx,
      introHtml: null,
      offers: source.info.offers,
    },
    sections: reviewsBeforeFaq(
      source.sections
        .filter((section) => GENERIC_SECTION_TYPES.has(section.type))
        .map((section) => (section.type === "relatedProducts" ? { ...section, handles: [] } : section)),
    ),
  };
}

const DEFAULT_TEMPLATE = buildDefaultTemplate();

/** "Driver (34″)" → the club, with its length in a quieter span. */
function setItem(item: string): string {
  const match = /^(.*) \((.+)\)$/.exec(item);
  return match ? `<li>${match[1]} <span class="nwg-pdp-set-length">${match[2]}</span></li>` : `<li>${item}</li>`;
}

function setIntro(lead: string, body: string, contents: string[]): string {
  return [
    `<p class="nwg-pdp-set-lead">${lead}</p>`,
    `<p>${body}</p>`,
    `<p class="nwg-pdp-set-heading">What’s in the set</p>`,
    `<ul class="nwg-pdp-set-list">${contents.map(setItem).join("")}</ul>`,
  ].join("");
}

/** Doral shoot reel: landscape cut, with the vertical cut on phones. */
function doralVideo(name: "daly-doral-3" | "daly-doral-4"): PdpSection {
  return {
    type: "featureVideo",
    video: {
      poster: `/videos/${name}-poster.jpg`,
      sources: [
        { media: "(max-width: 699px)", src: `/videos/${name}-mobile.mp4`, type: "video/mp4" },
        { src: `/videos/${name}.mp4`, type: "video/mp4" },
      ],
    },
  };
}

/** What ships in each John Daly Signature Set, keyed by product handle (also used by /llms.txt). "(…)" is the club length. */
export const signatureSetContents: Record<string, string[]> = {
  "junior-john-daly-signature-set-ages-5-8": [
    "Driver (34″)", "Hybrid (31″)", "7 Iron (29.5″)", "9 Iron (28.5″)", "Sand Wedge (28″)", "Putter (27″)", "Bag",
  ],
  "junior-john-daly-signature-set-ages-9-12": [
    "Driver (40″)", "Fairway Wood (37″)", "Hybrid (35″)", "7 Iron (33″)", "9 Iron (32″)", "Sand Wedge (31″)", "Putter (30″)", "Bag",
  ],
  "mens-john-daly-signature-set": ["Driver", "3-Wood", "5-Wood", "5-PW", "Sand Wedge", "Putter", "Bag"],
};

/**
 * Head and shaft materials for each Signature Set, shown in "Product details":
 * woods (and their shafts) in the first column, irons, putter and their shafts in the second.
 */
const signatureSetDetails: Record<string, [Array<[string, string]>, Array<[string, string]>]> = {
  "junior-john-daly-signature-set-ages-5-8": [
    [
      ["Driver", "Highest quality metal alloy"],
      ["Hybrid", "Highest quality metal alloy"],
    ],
    [
      ["Irons", "431 stainless steel"],
      ["Putter", "Metal alloy"],
      ["Shafts", "Low modulus graphite mix designed specifically for youth swing speeds"],
    ],
  ],
  "junior-john-daly-signature-set-ages-9-12": [
    [
      ["Driver", "Highest quality metal alloy"],
      ["Fairway wood", "Highest quality metal alloy"],
      ["Hybrid", "Highest quality metal alloy"],
    ],
    [
      ["Irons", "431 stainless steel"],
      ["Putter", "Metal alloy"],
      ["Shafts", "Low modulus graphite mix designed specifically for youth swing speeds"],
    ],
  ],
  "mens-john-daly-signature-set": [
    [
      ["Driver", "Ti 64 titanium head"],
      ["Fairway woods", "17-4 stainless steel head"],
      ["Hybrid", "17-4 stainless steel head"],
      ["Wood shafts", "High modulus graphite"],
    ],
    [
      ["Irons", "431 stainless steel"],
      ["Iron shafts", "Premium stainless steel"],
      ["Putter", "431 stainless steel"],
    ],
  ],
};

function detailsAccordion(handle: string) {
  const column = (rows: Array<[string, string]>) =>
    `<dl class="nwg-pdp-specs">${rows.map(([part, material]) => `<div><dt>${part}</dt><dd>${material}</dd></div>`).join("")}</dl>`;
  return { html: `<div class="nwg-pdp-specs-cols">${signatureSetDetails[handle].map(column).join("")}</div>`, title: "PRODUCT DETAILS" };
}

/** Takes the place of "You may also like" on the Signature Set pages. */
const DALY_QUOTE: PdpSection = {
  type: "quote",
  quote: "Northwestern Golf is part of golf history, and I’m proud to help bring it back.",
  attribution: "John Daly",
  caption: "Two-time major champion",
  image: "/images/daly/jd-caricature-white-sm.png",
};

/** Numbered "What’s in the bag" boards, built from the studio photos (public/images/daly). */
const SET_BOARDS: Record<string, string> = {
  "junior-john-daly-signature-set-ages-5-8": "/images/daly/junior-5-8-whats-in-the-set.jpg",
  "junior-john-daly-signature-set-ages-9-12": "/images/daly/junior-9-12-whats-in-the-set.jpg",
  "mens-john-daly-signature-set": "/images/daly/mens-whats-in-the-set.jpg",
};

/** The John Daly Signature Sets: default template plus their own lead-in, contents, Doral reel and Daly quote. */
function signatureSetTemplate(id: string, handle: string, introHtml: string, video: PdpSection): ProductPageTemplate {
  return {
    ...DEFAULT_TEMPLATE,
    id,
    // Product details first, then the shared Shipping & Returns.
    info: {
      ...DEFAULT_TEMPLATE.info,
      accordions: [detailsAccordion(handle), ...DEFAULT_TEMPLATE.info.accordions],
      introHtml,
      setBoard: SET_BOARDS[handle],
      // The "bag on course" shot repeats the main photo (same shot, slightly different crop).
      hiddenImages: ["-bag-course"],
      // The trust row under the buy buttons.
      offers: [
        { icon: "box", text: "30-day returns" },
        { icon: "shield", text: "1-year warranty" },
        { icon: "timer", text: "Golf since 1929" },
      ],
    },
    sections: DEFAULT_TEMPLATE.sections.map((section) => {
      if (section.type === "featureVideo") return video;
      if (section.type === "relatedProducts") return DALY_QUOTE;
      return section;
    }),
  };
}

const SIGNATURE_SET_TEMPLATES: Record<string, ProductPageTemplate> = {
  "junior-john-daly-signature-set-ages-5-8": signatureSetTemplate(
    "daly-junior-5-8",
    "junior-john-daly-signature-set-ages-5-8",
    setIntro(
      "Grip it and rip it.",
      "Their first real set, made to make the game fun from the very first swing. Everything a young golfer needs to get out there, tee it high and send it like Daly.",
      signatureSetContents["junior-john-daly-signature-set-ages-5-8"],
    ),
    doralVideo("daly-doral-4"),
  ),
  "junior-john-daly-signature-set-ages-9-12": signatureSetTemplate(
    "daly-junior-9-12",
    "junior-john-daly-signature-set-ages-9-12",
    setIntro(
      "Send it like Daly.",
      "The step-up set for growing players who are ready to swing big. Driver to putter, with a fairway wood for the long ones, so they can grip it and rip it all the way round.",
      signatureSetContents["junior-john-daly-signature-set-ages-9-12"],
    ),
    doralVideo("daly-doral-4"),
  ),
  "mens-john-daly-signature-set": signatureSetTemplate(
    "daly-mens",
    "mens-john-daly-signature-set",
    setIntro(
      "Grip it and rip it.",
      "Engineered to help you hit the longest, straightest drives of your life. A classic shape with modern, high-launch technology. Stop fixing your slice. Start splitting fairways, and send it like Daly.",
      signatureSetContents["mens-john-daly-signature-set"],
    ),
    doralVideo("daly-doral-3"),
  ),
};

/**
 * Single entry point for product-page template content. Swap the static map
 * for a metafield/metaobject query here without touching the components.
 */
export async function getProductPageContent(handle: string): Promise<ProductPageContent> {
  return SIGNATURE_SET_TEMPLATES[handle] ?? PRODUCT_TEMPLATES[handle] ?? DEFAULT_TEMPLATE;
}
