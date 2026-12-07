"use server";

import {
  addCartLine,
  CartOperationError,
  createCart,
  getCartById,
  isStockLimited,
  removeCartLine,
  type ServerCart,
  updateCartAttributes,
  updateCartLine,
} from "@/lib/shopify/cart";
import { cookies } from "next/headers";
import { ATTRIBUTION_COOKIE, parseAttributionCookie, UTM_KEYS } from "@/lib/attribution";
import {
  readCartId,
  writeCartId,
} from "@/lib/shopify/cart-session";
import { PREORDER_SHIP_NOTE } from "@/config/promo";
import { getStoreDomain } from "@/lib/shopify";
import { isRetailCartEnabled } from "@/lib/shopify/commerce-boundary";
import type {
  Cart,
  CartActionResult,
  CheckoutActionResult,
} from "@/lib/shopify/types";

const MAX_LINE_QUANTITY = 99;
const VARIANT_ID_PREFIX = "gid://shopify/ProductVariant/";
const LINE_ID_PREFIX = "gid://shopify/CartLine/";

function unavailable(): CartActionResult {
  return {
    cart: null,
    message: "Retail cart is configured but not connected yet.",
    ok: false,
  };
}

function validId(value: string, prefix: string) {
  return value.startsWith(prefix) && value.length > prefix.length && value.length <= 512;
}

function validQuantity(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_LINE_QUANTITY;
}

function messageFor(error: unknown) {
  if (error instanceof CartOperationError) return error.message;
  return "Shopify could not update the cart. Please try again.";
}

/**
 * Shopify returns checkout URLs on the store's primary Online Store domain.
 * After the headless cutover that is a Shopify-hosted subdomain (for example
 * checkout.northwestern.golf), so any HTTPS host on the brand domain is
 * accepted, along with the permanent *.myshopify.com domain.
 */
const BRAND_DOMAIN = "northwestern.golf";

function expectedCheckoutUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol === "https:" &&
      (host === getStoreDomain().toLowerCase() ||
        host === BRAND_DOMAIN ||
        host.endsWith(`.${BRAND_DOMAIN}`))
    );
  } catch {
    return false;
  }
}

/**
 * Hands the shopper's source (src/lib/attribution.ts) to Shopify: as cart attributes, which
 * show on the order under "Additional details", and as UTMs on the checkout URL, which
 * Shopify's own reports use for the order's source. Never blocks checkout.
 */
async function withAttribution(cart: ServerCart) {
  const attribution = parseAttributionCookie((await cookies()).get(ATTRIBUTION_COOKIE)?.value);
  const entries = Object.entries(attribution) as Array<[string, string]>;
  if (!entries.length) return cart.safe.checkoutUrl;

  try {
    await updateCartAttributes(cart.id, entries.map(([key, value]) => ({ key, value })));
  } catch {
    // The order just won't carry the source.
  }

  const url = new URL(cart.safe.checkoutUrl);
  for (const key of UTM_KEYS) {
    if (attribution[key]) url.searchParams.set(key, attribution[key]);
  }
  return url.toString();
}

function lineFor(lines: Cart["lines"] | undefined, merchandiseId: string) {
  return lines?.find((line) => line.merchandise.id === merchandiseId);
}

/** Shopify keeps sold-out lines at quantity 0 with a warning; take them out so the cart only shows what can be bought. */
async function withoutSoldOutLines(cart: ServerCart): Promise<ServerCart> {
  const soldOut = cart.safe.lines.filter((line) => line.quantity < 1).map((line) => line.id);
  if (!soldOut.length) return cart;
  const cleaned = await removeCartLine(cart.id, soldOut);
  return { ...cleaned, stockLimitedTargets: cart.stockLimitedTargets };
}

async function currentServerCart() {
  const cartId = await readCartId();
  if (!cartId) return null;
  const cart = await getCartById(cartId);
  return cart ? withoutSoldOutLines(cart) : null;
}

export async function getCartAction(): Promise<CartActionResult> {
  if (!isRetailCartEnabled()) return unavailable();

  try {
    const cart = await currentServerCart();
    if (!cart) {
      return { cart: null, message: "", ok: true };
    }

    return { cart: cart.safe, message: "", ok: true };
  } catch {
    return {
      cart: null,
      message: "Your saved cart could not be restored. Add an item to start a new cart.",
      ok: false,
    };
  }
}

export async function addCartLineAction(
  merchandiseId: string,
  quantity: number,
  preorder = false,
): Promise<CartActionResult> {
  if (!isRetailCartEnabled()) return unavailable();
  if (!validId(merchandiseId, VARIANT_ID_PREFIX) || !validQuantity(quantity)) {
    return { cart: null, message: "Choose a valid product option and quantity.", ok: false };
  }

  // Saved on the order line, so checkout, the confirmation email and the 3PL see it.
  const attributes = preorder ? [{ key: "Pre-order", value: PREORDER_SHIP_NOTE }] : [];

  try {
    const cartId = await readCartId();
    let cart;
    // How many of this item were already in the cart, so a stock-limited add can be undone.
    let previousQuantity = 0;

    if (cartId) {
      try {
        const existing = await getCartById(cartId);
        previousQuantity = lineFor(existing?.safe.lines, merchandiseId)?.quantity ?? 0;
        cart = await addCartLine(cartId, merchandiseId, quantity, attributes);
      } catch (error) {
        const existing = await getCartById(cartId).catch(() => null);
        if (existing) throw error;
        previousQuantity = 0;
        cart = await createCart(merchandiseId, quantity, attributes);
      }
    } else {
      cart = await createCart(merchandiseId, quantity, attributes);
    }

    const addedLine = lineFor(cart.safe.lines, merchandiseId);
    const addLimited = !addedLine || addedLine.quantity < 1 || isStockLimited(cart, addedLine);
    cart = await withoutSoldOutLines(cart);
    if (addLimited) {
      // Never leave a partial or out-of-stock add in the cart: put the line back as it was.
      const line = lineFor(cart.safe.lines, merchandiseId);
      if (line && line.quantity !== previousQuantity) {
        cart = previousQuantity > 0
          ? await updateCartLine(cart.id, line.id, previousQuantity)
          : await removeCartLine(cart.id, line.id);
      }
      await writeCartId(cart.id);
      return {
        cart: cart.safe,
        message: previousQuantity > 0
          ? `Sorry, we don't have more of this set in stock. Your cart already has ${previousQuantity}.`
          : "Sorry, this set is out of stock right now.",
        ok: false,
      };
    }

    await writeCartId(cart.id);
    return { cart: cart.safe, message: "Added to cart.", ok: true };
  } catch (error) {
    return { cart: null, message: messageFor(error), ok: false };
  }
}

export async function updateCartLineAction(
  lineId: string,
  quantity: number,
): Promise<CartActionResult> {
  if (!isRetailCartEnabled()) return unavailable();
  if (!validId(lineId, LINE_ID_PREFIX) || !validQuantity(quantity)) {
    return { cart: null, message: "Choose a valid cart quantity.", ok: false };
  }

  try {
    const cartId = await readCartId();
    if (!cartId) return { cart: null, message: "Your cart has expired.", ok: false };
    let cart = await updateCartLine(cartId, lineId, quantity);
    const updated = cart.safe.lines.find((candidate) => candidate.id === lineId);
    const updateLimited = !updated || updated.quantity < 1 || isStockLimited(cart, updated);
    cart = await withoutSoldOutLines(cart);
    await writeCartId(cart.id);
    const line = cart.safe.lines.find((candidate) => candidate.id === lineId);
    if (updateLimited) {
      // Shopify caps the line at what's in stock; show that cart and say why.
      return {
        cart: cart.safe,
        message: line
          ? `Sorry, only ${line.quantity} of this set ${line.quantity === 1 ? "is" : "are"} in stock.`
          : "Sorry, this set is out of stock right now.",
        ok: false,
      };
    }
    return { cart: cart.safe, message: "Cart updated.", ok: true };
  } catch (error) {
    return { cart: null, message: messageFor(error), ok: false };
  }
}

export async function removeCartLineAction(lineId: string): Promise<CartActionResult> {
  if (!isRetailCartEnabled()) return unavailable();
  if (!validId(lineId, LINE_ID_PREFIX)) {
    return { cart: null, message: "That cart item could not be removed.", ok: false };
  }

  try {
    const cartId = await readCartId();
    if (!cartId) return { cart: null, message: "Your cart has expired.", ok: false };
    const cart = await withoutSoldOutLines(await removeCartLine(cartId, lineId));
    await writeCartId(cart.id);
    return { cart: cart.safe, message: "Item removed.", ok: true };
  } catch (error) {
    return { cart: null, message: messageFor(error), ok: false };
  }
}

export async function getCheckoutUrlAction(): Promise<CheckoutActionResult> {
  if (!isRetailCartEnabled()) {
    return { message: "Retail checkout is not connected yet.", ok: false, url: null };
  }

  try {
    const cart = await currentServerCart();
    if (!cart || cart.safe.totalQuantity < 1) {
      return { message: "Your cart is empty.", ok: false, url: null };
    }

    if (!expectedCheckoutUrl(cart.safe.checkoutUrl)) {
      return {
        message: "Shopify returned an unexpected checkout destination. Checkout was stopped.",
        ok: false,
        url: null,
      };
    }

    return { message: "", ok: true, url: await withAttribution(cart) };
  } catch {
    return {
      message: "Shopify checkout is temporarily unavailable. Please try again.",
      ok: false,
      url: null,
    };
  }
}
