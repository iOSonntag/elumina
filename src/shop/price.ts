import type { ShopProductHandle } from './addresses';
import { BEGINNER_SET_HANDLE, shopProductHandles } from './addresses';

export type ShopPrices = Partial<Record<ShopProductHandle, number>>;

const SHOP_CURRENCY = 'EUR';

// Euros without a leading zero, a point, and exactly two digits of cents.
const DECIMAL_AMOUNT_PATTERN = /^(?:0|[1-9][0-9]*)\.[0-9]{2}$/;

// The widest amount the price slot reserves its box for; a higher price shows none.
export const MAXIMUM_AMOUNT_CENTS = 99_999;

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isUnknownArray = (value: unknown): value is unknown[] => {
  return Array.isArray(value);
};

const isShopProductHandle = (value: string): value is ShopProductHandle => {
  return shopProductHandles.some((handle) => handle === value);
};

const parseAmountCents = (amountText: unknown): number | null => {
  if (typeof amountText !== 'string') {
    return null;
  }

  if (!DECIMAL_AMOUNT_PATTERN.test(amountText)) {
    return null;
  }

  const amountCents = Number.parseInt(amountText.replace('.', ''), 10);

  if (amountCents <= 0 || amountCents > MAXIMUM_AMOUNT_CENTS) {
    return null;
  }

  return amountCents;
};

const parseVariantAmountsCents = (variants: unknown): number[] | null => {
  if (!isUnknownArray(variants) || variants.length === 0) {
    return null;
  }

  const amountsCents: number[] = [];

  for (const variant of variants) {
    if (!isRecord(variant)) {
      return null;
    }

    const amountCents = parseAmountCents(variant.price);

    if (amountCents === null) {
      return null;
    }

    amountsCents.push(amountCents);
  }

  return amountsCents;
};

// A product whose variants differ in price has no one price to show.
const findSharedAmountCents = (amountsCents: number[]): number | null => {
  const [firstAmountCents] = amountsCents;

  if (firstAmountCents === undefined) {
    return null;
  }

  if (amountsCents.some((amountCents) => amountCents !== firstAmountCents)) {
    return null;
  }

  return firstAmountCents;
};

const parseCatalogueAmountsCents = (catalogue: unknown): ShopPrices | null => {
  if (!isRecord(catalogue) || !isUnknownArray(catalogue.products)) {
    return null;
  }

  const prices: ShopPrices = {};

  for (const product of catalogue.products) {
    if (!isRecord(product) || typeof product.handle !== 'string') {
      return null;
    }

    if (!isShopProductHandle(product.handle)) {
      continue;
    }

    const amountsCents = parseVariantAmountsCents(product.variants);

    if (amountsCents === null) {
      return null;
    }

    const sharedAmountCents = findSharedAmountCents(amountsCents);

    if (sharedAmountCents !== null) {
      prices[product.handle] = sharedAmountCents;
    }
  }

  return prices;
};

const parseWitnessAmountCents = (currencyWitness: unknown): number | null => {
  if (!isRecord(currencyWitness) || !isRecord(currencyWitness.product)) {
    return null;
  }

  const product = currencyWitness.product;

  if (
    product.handle !== BEGINNER_SET_HANDLE ||
    !isUnknownArray(product.variants)
  ) {
    return null;
  }

  const [firstVariant] = product.variants;

  if (
    !isRecord(firstVariant) ||
    firstVariant.price_currency !== SHOP_CURRENCY
  ) {
    return null;
  }

  return parseAmountCents(firstVariant.price);
};

// The catalogue names no currency; the witness holds it to the euro market.
export const parseShopPrices = (params: {
  catalogue: unknown;
  currencyWitness: unknown;
}): ShopPrices | null => {
  const witnessAmountCents = parseWitnessAmountCents(params.currencyWitness);

  if (witnessAmountCents === null) {
    return null;
  }

  const prices = parseCatalogueAmountsCents(params.catalogue);

  if (prices === null) {
    return null;
  }

  if (prices[BEGINNER_SET_HANDLE] !== witnessAmountCents) {
    return null;
  }

  return prices;
};

export const formatEuroCents = (amountCents: number): string => {
  const euroFormat = new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: SHOP_CURRENCY,
  });

  return euroFormat.format(amountCents / 100);
};
