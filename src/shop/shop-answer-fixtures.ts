import { BEGINNER_SET_HANDLE, shopProductHandles } from './addresses';
import type { ShopProductHandle } from './addresses';

// Cut down from the answers the shop gave on 2026-11-28 to the fields the page reads.

type CatalogueProductBody = {
  handle: string;
  variants: { price: unknown }[];
};

export const realProductAmounts = {
  'lightit-beginner-set': '195.00',
  'spot-light-black': '49.90',
  'spot-light-white': '49.90',
  'schiene-schwarz-pro-meter': '14.90',
  'schiene-weiss-pro-meter': '14.90',
  'steckdosennetzteil-schwarz-15w': '29.90',
  'deckennetzteil-weiss-25w': '34.90',
  'einbaunetzteil-60w': '49.90',
} as const satisfies Record<ShopProductHandle, string>;

export const buildCatalogueProduct = (
  handle: string,
  prices: unknown[],
): CatalogueProductBody => {
  return {
    handle: handle,
    variants: prices.map((price) => ({ price: price })),
  };
};

export const buildCatalogueBody = (products: unknown[]): unknown => {
  return { products: products };
};

export const buildCurrencyWitnessBody = (params: {
  handle: string;
  price: unknown;
  currency: unknown;
}): unknown => {
  return {
    product: {
      handle: params.handle,
      variants: [{ price: params.price, price_currency: params.currency }],
    },
  };
};

export const realBeginnerSetProduct = buildCatalogueProduct(
  BEGINNER_SET_HANDLE,
  [realProductAmounts[BEGINNER_SET_HANDLE]],
);

export const realCatalogueProducts: CatalogueProductBody[] =
  shopProductHandles.map((handle) => {
    if (handle === BEGINNER_SET_HANDLE) {
      return realBeginnerSetProduct;
    }

    return buildCatalogueProduct(handle, [realProductAmounts[handle]]);
  });

export const realCatalogueBody = buildCatalogueBody(realCatalogueProducts);

export const euroWitnessBody = buildCurrencyWitnessBody({
  handle: BEGINNER_SET_HANDLE,
  price: realProductAmounts[BEGINNER_SET_HANDLE],
  currency: 'EUR',
});
