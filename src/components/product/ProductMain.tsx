"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type CSSProperties } from "react";
import { addCartLineAction, getCheckoutUrlAction } from "@/app/cart/actions";
import { publishCartUpdate } from "@/components/cart/cart-events";
import { formatMoney } from "@/components/commerce/Money";
import { PdpDeal } from "@/components/promo/PdpDeal";
import { PREORDER_DELIVERY_NOTE, promoEvents, UNAVAILABLE_LABEL, UNAVAILABLE_NOTE } from "@/config/promo";
import { decorateForCrossDomain, itemCategory, itemId, trackCart, trackEcommerce, type AnalyticsItem } from "@/lib/analytics";
import { trackKlaviyoAddedToCart, trackKlaviyoViewedProduct } from "@/lib/klaviyo";
import { isPreorderVariant, isPurchasable } from "@/lib/preorder";
import type { ProductInfoContent } from "@/lib/product-content";
import type { Money, Product, ProductVariant } from "@/lib/shopify";
import { ChevronSmallIcon, InfoCircleIcon, OfferIcon, ShopPayLogo, StarIcon } from "./icons";
import { ProductGallery } from "./ProductGallery";

const GOVX_ICON = "https://cdn.shopify.com/extensions/01a13144-9e58-72de-8899-4066b420ebeb/0.0.18/assets/govx-id.svg";

function optionMap(variant: ProductVariant) {
  return Object.fromEntries(variant.selectedOptions.map((option) => [option.name, option.value]));
}

type PickerOption = { id: string; name: string; swatches: Record<string, string>; values: string[] };

/**
 * Option values in the order Liquid renders them on live (first appearance
 * across variants), with any Shopify colour-swatch metadata.
 */
function orderedOptions(product: Product): PickerOption[] {
  return product.options
    .filter((option) => !(option.name === "Title" && option.values.length === 1 && option.values[0] === "Default Title"))
    .map((option) => {
      const values: string[] = [];
      for (const variant of product.variants) {
        const value = variant.selectedOptions.find((item) => item.name === option.name)?.value;
        if (value && !values.includes(value)) values.push(value);
      }
      for (const value of option.values) if (!values.includes(value)) values.push(value);
      const swatches: Record<string, string> = {};
      for (const value of option.optionValues ?? []) if (value.swatch?.color) swatches[value.name] = value.swatch.color;
      return { id: option.id, name: option.name, swatches, values };
    });
}

function numericVariantId(id: string) {
  return id.replace("gid://shopify/ProductVariant/", "");
}

/**
 * Shop Pay Installments copy as rendered by Shopify's payment-terms widget:
 * 0% split pay for $35–$999.99 and 15% APR monthly plans from $50.
 */
function installments(price: Money) {
  const amount = Number(price.amount);
  const money = (value: number) => formatMoney({ amount: value.toFixed(2), currencyCode: price.currencyCode });
  const rate = 0.15 / 12;
  const monthly = (amount * rate) / (1 - (1 + rate) ** -12);
  if (amount >= 1000 && amount <= 30000) return { lead: "From ", monthly: money(monthly), perPayment: false };
  if (amount >= 50) return { lead: "4 interest-free installments, or from ", monthly: money(monthly), perPayment: false };
  if (amount >= 35) return { lead: "2 interest-free installments of ", monthly: money(amount / 2), perPayment: true };
  return null;
}

/** A product variant as a GA4 item, with category and any sale discount. */
function gaItem(
  product: { id: string; title: string },
  variant: { compareAtPrice?: { amount: string } | null; id: string; price: { amount: string }; title: string },
): AnalyticsItem {
  const price = Number(variant.price.amount);
  const compareAt = Number(variant.compareAtPrice?.amount ?? 0);
  return {
    ...(compareAt > price ? { discount: Number((compareAt - price).toFixed(2)) } : {}),
    item_category: itemCategory(product.title),
    item_id: itemId(product.id, variant.id),
    item_name: product.title,
    item_variant: variant.title,
    price,
    quantity: 1,
  };
}

export function ProductMain({
  cartEnabled,
  info,
  initialVariantId,
  product,
  rating,
  reviewQuote,
}: {
  cartEnabled: boolean;
  info: ProductInfoContent;
  initialVariantId?: string;
  product: Product;
  /** Klaviyo Reviews summary under the title: the product's own, or the store's when it has none. */
  rating?: { count: number; storeWide: boolean; value: number };
  /** A five-star customer quote under the price (product set when it's about another product). */
  reviewQuote?: { author: string; product: { handle: string; title: string } | null; rating: number; text: string; total: number; verified: boolean };
}) {
  const requestedVariant = product.variants.find((variant) => numericVariantId(variant.id) === initialVariantId);
  const initialVariant =
    requestedVariant ?? product.variants.find(isPurchasable) ?? product.variants[0];
  const [selected, setSelected] = useState<Record<string, string>>(initialVariant ? optionMap(initialVariant) : {});
  const [hasSelectedVariant, setHasSelectedVariant] = useState(false);
  const media = product.images;
  // Like Liquid's `selected_variant`, only an explicit ?variant= jumps to its media.
  const initialMediaIndex = Math.max(0, media.findIndex((image) => image.id === requestedVariant?.image?.id));
  const [activeMediaIndex, setActiveMediaIndex] = useState(initialMediaIndex);
  const [cartMessage, setCartMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isAdding, startAdding] = useTransition();
  const [isBuying, startBuying] = useTransition();

  const variant =
    product.variants.find((candidate) => candidate.selectedOptions.every((option) => selected[option.name] === option.value)) ??
    initialVariant;
  const price = variant?.price ?? product.priceRange.minVariantPrice;
  const compareAt = variant?.compareAtPrice;
  const onSale = Boolean(compareAt && Number(compareAt.amount) > Number(price.amount));
  const available = isPurchasable(variant);
  const preorder = isPreorderVariant(variant);
  const terms = installments(price);
  const buyLabel = isAdding ? "Adding…" : !available ? UNAVAILABLE_LABEL : preorder ? "Pre-order now" : "Add to cart";

  // Phone sticky bar: shown while the main buy button is off screen.
  const buyRef = useRef<HTMLDivElement>(null);
  const [buyInView, setBuyInView] = useState(true);
  useEffect(() => {
    const target = buyRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setBuyInView(entry.isIntersecting));
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  // The option that actually varies (Flex, Hand); the sticky bar names the one it will add.
  const choiceName = useMemo(() => {
    const names = product.variants[0]?.selectedOptions.map((option) => option.name) ?? [];
    return names.find((name) => new Set(product.variants.map((item) => item.selectedOptions.find((option) => option.name === name)?.value)).size > 1);
  }, [product.variants]);

  // One tap adds the selected variant (the first in-stock one by default). Only a
  // variant that can't be bought sends the shopper back up to the options.
  function stickyBuy() {
    if (!available) {
      buyRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      return;
    }
    addToCart();
  }
  const visibleOptions = useMemo(() => orderedOptions(product), [product]);

  useEffect(() => {
    if (!hasSelectedVariant || !variant) return;
    const url = new URL(window.location.href);
    url.searchParams.set("variant", numericVariantId(variant.id));
    window.history.replaceState(window.history.state, "", url);
  }, [hasSelectedVariant, variant]);

  function chooseOption(name: string, value: string) {
    setHasSelectedVariant(true);
    setCartMessage(null);
    const next = { ...selected, [name]: value };
    const exact = product.variants.find((candidate) => candidate.selectedOptions.every((option) => next[option.name] === option.value));
    const fallback = product.variants.find((candidate) => candidate.selectedOptions.some((option) => option.name === name && option.value === value));
    const resolved = exact ?? fallback;
    setSelected(resolved ? optionMap(resolved) : next);
    const imageId = resolved?.image?.id;
    if (imageId) {
      const index = media.findIndex((image) => image.id === imageId);
      if (index >= 0) setActiveMediaIndex(index);
    }
  }

  // One view_item per product page view (not per option change).
  useEffect(() => {
    const viewed = initialVariant ?? product.variants[0];
    if (!viewed) return;
    trackEcommerce("view_item", viewed.price.currencyCode, [
      gaItem(product, viewed),
    ]);
    trackKlaviyoViewedProduct(product, viewed);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per product
  }, [product.id]);

  function addToCart() {
    if (!variant || !cartEnabled || !available) return;
    setCartMessage(null);
    startAdding(async () => {
      const result = await addCartLineAction(variant.id, 1, preorder);
      setCartMessage({ ok: result.ok, text: result.message });
      if (result.ok && result.cart) {
        publishCartUpdate(result.cart, true, result.message);
        trackEcommerce("add_to_cart", variant.price.currencyCode, [
          gaItem(product, variant),
        ]);
        trackKlaviyoAddedToCart(product, variant);
      }
    });
  }

  // Buy now: add this set and go straight to Shopify checkout (skips the cart drawer).
  function buyNow() {
    if (!variant || !cartEnabled || !available) return;
    setCartMessage(null);
    startBuying(async () => {
      const added = await addCartLineAction(variant.id, 1, preorder);
      if (!added.ok || !added.cart) {
        setCartMessage({ ok: false, text: added.message });
        return;
      }
      trackEcommerce("add_to_cart", variant.price.currencyCode, [gaItem(product, variant)]);
      trackKlaviyoAddedToCart(product, variant);
      const checkout = await getCheckoutUrlAction();
      if (!checkout.ok || !checkout.url) {
        publishCartUpdate(added.cart, true, added.message);
        setCartMessage({ ok: false, text: checkout.message });
        return;
      }
      trackCart("begin_checkout", added.cart);
      window.location.assign(decorateForCrossDomain(checkout.url));
    });
  }

  // "Junior … Set – Ages 5-8": show the trailing qualifier as a smaller subtitle.
  const [titleMain, titleSub] = product.title.split(/\s+[–—-]\s+(?=[^–—]*$)/);

  return (
    <section className="nwg-pdp-main">
      <div className="nwg-pdp-main__grid">
        <ProductGallery
          activeIndex={activeMediaIndex}
          media={media}
          onActiveIndexChange={setActiveMediaIndex}
          productTitle={product.title}
        />

        <div className="nwg-pdp-info">
          <h1 className="nwg-pdp-info__title">
            {titleMain}
            {titleSub ? (
              <>
                <span className="sr-only"> – </span>
                <span className="nwg-pdp-info__subtitle">{titleSub}</span>
              </>
            ) : null}
          </h1>

          {rating ? (
            <a className="nwg-pdp-stars" href="#nwg-pdp-reviews">
              <span aria-hidden="true" className="nwg-pdp-stars__icons">
                {Array.from({ length: 5 }, (_, index) => (
                  <StarIcon className={index < Math.round(rating.value) ? "is-filled" : undefined} key={index} />
                ))}
              </span>
              <span className="sr-only">Rated {rating.value.toFixed(1)} out of 5. </span>
              <span className="nwg-pdp-stars__value" aria-hidden="true">{rating.value.toFixed(1)}</span>
              <span className="nwg-pdp-stars__count">
                {rating.storeWide
                  ? `(${rating.count} Northwestern customer review${rating.count === 1 ? "" : "s"})`
                  : `${rating.count} review${rating.count === 1 ? "" : "s"}`}
              </span>
            </a>
          ) : null}

          {info.introHtml ? (
            <div className="nwg-pdp-info__block nwg-pdp-info__intro nwg-pdp-prose" dangerouslySetInnerHTML={{ __html: info.introHtml }} />
          ) : null}

          <div aria-live="polite" className="nwg-pdp-info__block nwg-pdp-info__price">
            <span className="nwg-pdp-price">
              <span className="sr-only">Sale price</span>
              {formatMoney(price)}
            </span>
            {onSale && compareAt ? (
              <s className="nwg-pdp-price nwg-pdp-price--compare">
                <span className="sr-only">Regular price</span>
                {formatMoney(compareAt)}
              </s>
            ) : null}
            {preorder ? <span className="nwg-pdp-badge nwg-pdp-badge--preorder">Pre-order</span> : null}
            {!available ? (
              <span className="nwg-pdp-badge">{UNAVAILABLE_LABEL}</span>
            ) : onSale && compareAt ? (
              <span className="nwg-pdp-badge nwg-pdp-badge--sale">
                Save {formatMoney({ amount: (Number(compareAt.amount) - Number(price.amount)).toFixed(2), currencyCode: price.currencyCode })}
              </span>
            ) : null}
          </div>

          {promoEvents.length > 0 && onSale && compareAt && available ? (
            <PdpDeal
              percentOff={Math.round((1 - Number(price.amount) / Number(compareAt.amount)) * 100)}
              promos={promoEvents}
              savings={formatMoney({ amount: (Number(compareAt.amount) - Number(price.amount)).toFixed(2), currencyCode: price.currencyCode })}
            />
          ) : null}

          {terms ? (
            <p className="nwg-pdp-info__block nwg-pdp-info__installments">
              {terms.lead}<strong>{terms.monthly}</strong>{terms.perPayment ? "" : "/mo"} with{" "}
              <span className="nwg-pdp-info__shop-logo"><ShopPayLogo height={14} width={34} /></span>
              <InfoCircleIcon className="nwg-pdp-info__installments-icon" height={20} width={20} />
            </p>
          ) : null}

          {reviewQuote ? (
            <figure className="nwg-pdp-info__block nwg-pdp-highlight">
              <span aria-label={`Rated ${reviewQuote.rating} out of 5 stars`} className="nwg-pdp-stars__icons" role="img">
                {Array.from({ length: 5 }, (_, index) => (
                  <StarIcon className={index < reviewQuote.rating ? "is-filled" : undefined} key={index} />
                ))}
              </span>
              <blockquote className="nwg-pdp-highlight__text">“{reviewQuote.text}”</blockquote>
              <figcaption className="nwg-pdp-highlight__meta">
                <span className="nwg-pdp-highlight__author">
                  {reviewQuote.author}
                  {reviewQuote.verified ? " · Verified buyer" : null}
                  {reviewQuote.product ? ` · on the ${reviewQuote.product.title}` : null}
                </span>
                {reviewQuote.product ? (
                  // About another set: this page has no reviews yet, so read it where it was written.
                  <a className="nwg-pdp-highlight__more" href={`/products/${reviewQuote.product.handle}#nwg-pdp-reviews`}>
                    Read the review
                  </a>
                ) : (
                  <a className="nwg-pdp-highlight__more" href="#nwg-pdp-reviews">
                    {reviewQuote.total === 1 ? "Read the review" : `Read all ${reviewQuote.total} reviews`}
                  </a>
                )}
              </figcaption>
            </figure>
          ) : null}

          <hr className="nwg-pdp-info__block nwg-pdp-info__separator" />

          {visibleOptions.length ? (
            <div className="nwg-pdp-info__block nwg-pdp-variants">
              {visibleOptions.map((option, optionIndex) => (
                <fieldset className="nwg-pdp-variants__option" key={option.id}>
                  <div className="nwg-pdp-variants__label">
                    <legend>{option.name}:</legend>
                    <span>{selected[option.name]}</span>
                  </div>
                  <div className={`nwg-pdp-variants__values${Object.keys(option.swatches).length ? " has-swatches" : ""}`}>
                    {option.values.map((value) => {
                      const previous = visibleOptions.slice(0, optionIndex);
                      const matches = (candidate: ProductVariant) =>
                        candidate.selectedOptions.some((item) => item.name === option.name && item.value === value) &&
                        previous.every((prev) => candidate.selectedOptions.some((item) => item.name === prev.name && item.value === selected[prev.name]));
                      const valueAvailable = product.variants.some((candidate) => isPurchasable(candidate) && matches(candidate));
                      const isSelected = selected[option.name] === value;
                      const color = option.swatches[value];
                      if (color) {
                        return (
                          <button
                            aria-label={`${value}${valueAvailable ? "" : ` (${UNAVAILABLE_LABEL.toLowerCase()})`}`}
                            aria-pressed={isSelected}
                            className={`nwg-pdp-color-swatch${isSelected ? " is-selected" : ""}${valueAvailable ? "" : " is-disabled"}`}
                            key={value}
                            onClick={() => chooseOption(option.name, value)}
                            style={{ "--swatch-color": color } as CSSProperties}
                            title={value}
                            type="button"
                          />
                        );
                      }
                      return (
                        <button
                          aria-pressed={isSelected}
                          className={`nwg-pdp-swatch${isSelected ? " is-selected" : ""}${valueAvailable ? "" : " is-disabled"}`}
                          key={value}
                          onClick={() => chooseOption(option.name, value)}
                          type="button"
                        >
                          <span>{value}</span>
                          {valueAvailable ? null : <span className="sr-only"> ({UNAVAILABLE_LABEL.toLowerCase()})</span>}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          ) : null}

          <div className="nwg-pdp-info__block nwg-pdp-info__buy" ref={buyRef}>
            <button
              className={`nwg-pdp-buy${available && cartEnabled ? "" : " is-subdued"}`}
              data-commerce-state={cartEnabled ? "retail" : "setup-pending"}
              disabled={!cartEnabled || !available || isAdding}
              onClick={addToCart}
              type="button"
            >
              {buyLabel}
            </button>
            {available && cartEnabled ? (
              <button className="nwg-pdp-buy nwg-pdp-buy--now" disabled={isAdding || isBuying} onClick={buyNow} type="button">
                {isBuying ? "Opening checkout…" : "Buy it now"}
              </button>
            ) : null}
            {preorder ? (
              <p className="nwg-pdp-info__preorder-note">
                <strong>Pre-order.</strong> {PREORDER_DELIVERY_NOTE}
              </p>
            ) : null}
            {!available ? <p className="nwg-pdp-info__preorder-note">{UNAVAILABLE_NOTE}</p> : null}
            {cartMessage ? (
              <p aria-live="polite" className={`nwg-pdp-info__cart-message${cartMessage.ok ? "" : " is-error"}`}>{cartMessage.text}</p>
            ) : null}
          </div>

          {info.offers.length ? (
            <div className="nwg-pdp-info__block nwg-pdp-offers">
              {info.offers.map((offer) => (
                <div className="nwg-pdp-offer" key={offer.text}>
                  <OfferIcon icon={offer.icon} />
                  <span>{offer.text}</span>
                </div>
              ))}
            </div>
          ) : null}

          {info.govx ? (
            // GOVX verification is a deferred commerce integration (see
            // COMMERCE_GATE.govx); the bar mirrors live but stays informational.
            <div className="nwg-pdp-info__block nwg-pdp-govx">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" height={24} loading="lazy" src={GOVX_ICON} width={24} />
              <p>Military, First Responder, Government Employee and Teacher discount available</p>
            </div>
          ) : null}

          {info.accordions.length ? (
            <div className="nwg-pdp-info__block nwg-pdp-accordions">
              {info.accordions.map((item) => (
                <details className="nwg-pdp-accordion" key={item.title}>
                  <summary>
                    <span>{item.title}</span>
                    <span aria-hidden="true" className="nwg-pdp-accordion__chevron"><ChevronSmallIcon /></span>
                  </summary>
                  <div className="nwg-pdp-accordion__content nwg-pdp-prose" dangerouslySetInnerHTML={{ __html: item.html }} />
                </details>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {/* Phones only (CSS): price + buy button pinned to the bottom once the main button scrolls away. */}
      <div aria-hidden={buyInView} className={`nwg-pdp-sticky${buyInView ? "" : " is-visible"}`} inert={buyInView}>
        <div className="nwg-pdp-sticky__price">
          <strong>{formatMoney(price)}</strong>
          {onSale && compareAt ? <s>{formatMoney(compareAt)}</s> : null}
          {choiceName && available ? <span>{choiceName}: {selected[choiceName]}</span> : null}
        </div>
        <button
          className="nwg-pdp-sticky__button"
          disabled={!cartEnabled || isAdding || isBuying}
          onClick={stickyBuy}
          type="button"
        >
          {available ? buyLabel : `Choose ${choiceName ?? "option"}`}
        </button>
      </div>
    </section>
  );
}
