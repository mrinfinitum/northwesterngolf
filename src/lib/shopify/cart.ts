import "server-only";

import {
  CART_ATTRIBUTES_UPDATE_MUTATION,
  CART_CREATE_MUTATION,
  CART_LINES_ADD_MUTATION,
  CART_LINES_REMOVE_MUTATION,
  CART_LINES_UPDATE_MUTATION,
} from "./mutations/cart";
import { CART_QUERY } from "./queries/cart";
import { shopifyFetch } from "./index";
import type { Cart, CartLine, Money } from "./types";

type RawCart = Omit<Cart, "lines"> & { id: string; lines: { nodes: CartLine[] } };

type CartPayload = {
  cart: RawCart | null;
  userErrors: Array<{ field?: string[]; message: string }>;
  warnings: Array<{ code: string; message: string; target: string }>;
};

export type ServerCart = {
  id: string;
  safe: Cart;
  /** Targets (cart line or merchandise IDs) Shopify couldn't give the requested quantity for. */
  stockLimitedTargets: string[];
  warnings: string[];
};

/** Cart warning codes Shopify uses when stock can't cover the requested quantity. */
const STOCK_WARNING_CODES = new Set(["MERCHANDISE_NOT_ENOUGH_STOCK", "MERCHANDISE_OUT_OF_STOCK"]);

const baseId = (id: string) => id.split("?")[0];

/** True when Shopify flagged this line's quantity as limited by stock (warnings for other lines don't count). */
export function isStockLimited(cart: ServerCart, line: { id: string; merchandise: { id: string } } | undefined) {
  if (!line) return false;
  const ids = new Set([baseId(line.id), baseId(line.merchandise.id)]);
  return cart.stockLimitedTargets.some((target) => ids.has(baseId(target)));
}

export class CartOperationError extends Error {}

function normalizeCart(cart: RawCart): ServerCart {
  const { id, lines, ...safeFields } = cart;

  return {
    id,
    safe: {
      ...safeFields,
      lines: lines.nodes,
    },
    stockLimitedTargets: [],
    warnings: [],
  };
}

function unwrapPayload(payload: CartPayload): ServerCart {
  if (payload.userErrors.length) {
    throw new CartOperationError(payload.userErrors[0].message);
  }

  if (!payload.cart) {
    throw new CartOperationError("Shopify did not return a cart.");
  }

  return {
    ...normalizeCart(payload.cart),
    stockLimitedTargets: payload.warnings
      .filter((warning) => STOCK_WARNING_CODES.has(warning.code))
      .map((warning) => warning.target),
    warnings: payload.warnings.map((warning) => warning.message),
  };
}

export async function getCartById(id: string): Promise<ServerCart | null> {
  const data = await shopifyFetch<{ cart: RawCart | null }>({
    cache: "no-store",
    query: CART_QUERY,
    variables: { id },
  });

  return data.cart ? normalizeCart(data.cart) : null;
}

export type CartLineAttribute = { key: string; value: string };

export async function createCart(
  merchandiseId: string,
  quantity: number,
  attributes: CartLineAttribute[] = [],
): Promise<ServerCart> {
  const data = await shopifyFetch<{ cartCreate: CartPayload }>({
    cache: "no-store",
    query: CART_CREATE_MUTATION,
    variables: {
      input: {
        lines: [{ attributes, merchandiseId, quantity }],
      },
    },
  });

  return unwrapPayload(data.cartCreate);
}

export async function addCartLine(
  cartId: string,
  merchandiseId: string,
  quantity: number,
  attributes: CartLineAttribute[] = [],
): Promise<ServerCart> {
  const data = await shopifyFetch<{ cartLinesAdd: CartPayload }>({
    cache: "no-store",
    query: CART_LINES_ADD_MUTATION,
    variables: {
      cartId,
      lines: [{ attributes, merchandiseId, quantity }],
    },
  });

  return unwrapPayload(data.cartLinesAdd);
}

export async function updateCartLine(
  cartId: string,
  lineId: string,
  quantity: number,
): Promise<ServerCart> {
  const data = await shopifyFetch<{ cartLinesUpdate: CartPayload }>({
    cache: "no-store",
    query: CART_LINES_UPDATE_MUTATION,
    variables: {
      cartId,
      lines: [{ id: lineId, quantity }],
    },
  });

  return unwrapPayload(data.cartLinesUpdate);
}

export async function removeCartLine(
  cartId: string,
  lineId: string | string[],
): Promise<ServerCart> {
  const data = await shopifyFetch<{ cartLinesRemove: CartPayload }>({
    cache: "no-store",
    query: CART_LINES_REMOVE_MUTATION,
    variables: { cartId, lineIds: Array.isArray(lineId) ? lineId : [lineId] },
  });

  return unwrapPayload(data.cartLinesRemove);
}

export function emptyCartCost(currencyCode = "USD"): Cart["cost"] {
  const zero: Money = { amount: "0", currencyCode };
  return { subtotalAmount: zero, totalAmount: zero, totalTaxAmount: null };
}

/** Sets cart-level attributes; they show on the order as "Additional details". Replaces the cart's existing attributes. */
export async function updateCartAttributes(cartId: string, attributes: CartLineAttribute[]): Promise<ServerCart> {
  const data = await shopifyFetch<{ cartAttributesUpdate: CartPayload }>({
    cache: "no-store",
    query: CART_ATTRIBUTES_UPDATE_MUTATION,
    variables: { attributes, cartId },
  });

  return unwrapPayload(data.cartAttributesUpdate);
}
