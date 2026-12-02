import { SHIPPING } from "@/config/shipping";
import { jsonLdScript } from "@/lib/seo";

const shippingDays = `${SHIPPING.standardDays.min}–${SHIPPING.standardDays.max}`;

/**
 * Homepage FAQ: plain answers to what people search about John Daly golf clubs,
 * written as crawlable text (the rest of the homepage is mostly imagery).
 * Facts come from the product pages, src/config/site.ts and src/config/shipping.ts;
 * keep them in step. Shipped with FAQPage structured data.
 */
const FAQS = [
  {
    answer:
      "Northwestern Golf makes them. We have built clubs for everyday golfers since 1929, and in 2026 two-time major champion John Daly launched his Signature line of golf clubs with us.",
    question: "Who makes John Daly golf clubs?",
  },
  {
    answer:
      "The Men's John Daly Signature Set is a complete set: driver, 3- and 5-wood, 5-PW irons, sand wedge and putter, with a matching stand bag. It comes in Stiff or Regular flex.",
    question: "What comes in the men's John Daly golf club set?",
  },
  {
    answer:
      "Yes. The Junior John Daly Signature Sets come in two sizes, ages 5-8 and ages 9-12. Each is a complete right- or left-handed set with a matching stand bag.",
    question: "Are there John Daly golf clubs for kids?",
  },
  {
    answer: `Standard shipping is a flat $${Number(SHIPPING.standardPrice)} to U.S. addresses and takes ${shippingDays} business days once your set ships from ${SHIPPING.shipsFrom}. Faster FedEx options are priced at checkout.`,
    question: "How much is shipping, and how fast is it?",
  },
  {
    answer:
      "Every set comes with 30-day returns and a 1-year warranty, so you can play your new clubs and get comfortable with them. If the set isn't right for you, we'll help you make it right.",
    question: "What if the clubs aren't right for me?",
  },
] as const;

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map(({ answer, question }) => ({
    "@type": "Question",
    acceptedAnswer: { "@type": "Answer", text: answer },
    name: question,
  })),
};

export function HomeFaq() {
  return (
    <section aria-labelledby="home-faq-heading" className="home-faq">
      <script dangerouslySetInnerHTML={jsonLdScript(faqJsonLd)} type="application/ld+json" />
      <div className="home-faq__inner">
        <h2 className="home-faq__heading" id="home-faq-heading">John Daly golf clubs: common questions</h2>
        <div className="home-faq__list">
          {FAQS.map(({ answer, question }) => (
            <details className="home-faq__item" key={question}>
              <summary className="home-faq__question">{question}</summary>
              <p className="home-faq__answer">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
