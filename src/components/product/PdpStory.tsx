import type { FeatureVideoSection, QuoteSection, RichTextSection } from "@/lib/product-content";
import Image from "next/image";
import { FeatureVideoPlayer } from "./FeatureVideoPlayer";

export function PdpRichText({ section }: { section: RichTextSection }) {
  return (
    <section className="nwg-pdp-richtext">
      <div className="nwg-pdp-richtext__inner">
        <p className="nwg-pdp-richtext__heading">{section.heading}</p>
        <div className="nwg-pdp-richtext__body" dangerouslySetInnerHTML={{ __html: section.bodyHtml }} />
      </div>
    </section>
  );
}

export function PdpFeatureVideo({ section }: { section: FeatureVideoSection }) {
  return (
    <section className="nwg-pdp-feature-video">
      <FeatureVideoPlayer video={section.video} />
    </section>
  );
}

export function PdpQuote({ section }: { section: QuoteSection }) {
  return (
    <section className="nwg-pdp-quote">
      <figure className="nwg-pdp-quote__inner">
        {section.image ? <Image alt="" className="nwg-pdp-quote__mark" height={124} src={section.image} width={124} /> : null}
        <blockquote className="nwg-pdp-quote__text">
          <p>“{section.quote}”</p>
        </blockquote>
        <figcaption className="nwg-pdp-quote__by">
          <span className="nwg-pdp-quote__name">{section.attribution}</span>
          {section.caption ? <span className="nwg-pdp-quote__caption">{section.caption}</span> : null}
        </figcaption>
      </figure>
    </section>
  );
}
