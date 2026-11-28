import { describe, expect, it } from 'vitest';

import { formatEuroCents, parseShopPrices } from './price';

const buildCatalogueProduct = (
  handle: string,
  prices: unknown[],
): Record<string, unknown> => {
  return {
    handle: handle,
    variants: prices.map((price) => ({ price: price })),
  };
};

const buildCatalogue = (
  products: Record<string, unknown>[],
): Record<string, unknown> => {
  return { products: products };
};

const buildWitness = (params: {
  handle: string;
  price: unknown;
  currency: unknown;
}): Record<string, unknown> => {
  return {
    product: {
      handle: params.handle,
      variants: [{ price: params.price, price_currency: params.currency }],
    },
  };
};

const shopCatalogueProducts = [
  buildCatalogueProduct('lightit-beginner-set', ['195.00']),
  buildCatalogueProduct('einbaunetzteil-60w', ['49.90']),
  buildCatalogueProduct('deckennetzteil-weiss-25w', ['34.90']),
  buildCatalogueProduct('steckdosennetzteil-schwarz-15w', ['29.90']),
  buildCatalogueProduct('schiene-weiss-pro-meter', ['14.90']),
  buildCatalogueProduct('schiene-schwarz-pro-meter', ['14.90']),
  buildCatalogueProduct('spot-light-black', ['49.90']),
  buildCatalogueProduct('spot-light-white', ['49.90']),
];

const shopCatalogue = buildCatalogue(shopCatalogueProducts);

const euroWitness = buildWitness({
  handle: 'lightit-beginner-set',
  price: '195.00',
  currency: 'EUR',
});

const parseWithEuroWitness = (
  catalogue: unknown,
): ReturnType<typeof parseShopPrices> => {
  return parseShopPrices({
    catalogue: catalogue,
    currencyWitness: euroWitness,
  });
};

describe('parseShopPrices', () => {
  it('reads the eight prices of the shop from the real pair of answers', () => {
    expect(parseWithEuroWitness(shopCatalogue)).toEqual({
      'lightit-beginner-set': 19500,
      'einbaunetzteil-60w': 4990,
      'deckennetzteil-weiss-25w': 3490,
      'steckdosennetzteil-schwarz-15w': 2990,
      'schiene-weiss-pro-meter': 1490,
      'schiene-schwarz-pro-meter': 1490,
      'spot-light-black': 4990,
      'spot-light-white': 4990,
    });
  });

  it('yields nothing when the witness names another currency', () => {
    const francWitness = buildWitness({
      handle: 'lightit-beginner-set',
      price: '195.00',
      currency: 'CHF',
    });

    expect(
      parseShopPrices({
        catalogue: shopCatalogue,
        currencyWitness: francWitness,
      }),
    ).toBeNull();
  });

  it('yields nothing when the witness names no currency', () => {
    const witness = buildWitness({
      handle: 'lightit-beginner-set',
      price: '195.00',
      currency: null,
    });

    expect(
      parseShopPrices({ catalogue: shopCatalogue, currencyWitness: witness }),
    ).toBeNull();
  });

  it('yields nothing when the witness names another product', () => {
    const witness = buildWitness({
      handle: 'spot-light-black',
      price: '195.00',
      currency: 'EUR',
    });

    expect(
      parseShopPrices({ catalogue: shopCatalogue, currencyWitness: witness }),
    ).toBeNull();
  });

  it('yields nothing when the two amounts of the Beginner Set differ', () => {
    const witness = buildWitness({
      handle: 'lightit-beginner-set',
      price: '189.00',
      currency: 'EUR',
    });

    expect(
      parseShopPrices({ catalogue: shopCatalogue, currencyWitness: witness }),
    ).toBeNull();
  });

  it('yields the other prices when the catalogue lacks one product', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', ['49.90']),
    ]);

    expect(parseWithEuroWitness(catalogue)).toEqual({
      'lightit-beginner-set': 19500,
      'spot-light-black': 4990,
    });
  });

  it('yields nothing when the catalogue lacks the Beginner Set it is held by', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('spot-light-black', ['49.90']),
    ]);

    expect(parseWithEuroWitness(catalogue)).toBeNull();
  });

  it('ignores a product outside the union, whatever its variants hold', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      { handle: 'gutschein', variants: 'none' },
    ]);

    expect(parseWithEuroWitness(catalogue)).toEqual({
      'lightit-beginner-set': 19500,
    });
  });

  it('yields nothing for all products when one price is malformed', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', ['49.9']),
    ]);

    expect(parseWithEuroWitness(catalogue)).toBeNull();
  });

  it('leaves out a product whose variants differ in price, and keeps the others', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', ['49.90', '54.90']),
      buildCatalogueProduct('spot-light-white', ['49.90', '49.90']),
    ]);

    expect(parseWithEuroWitness(catalogue)).toEqual({
      'lightit-beginner-set': 19500,
      'spot-light-white': 4990,
    });
  });

  it('yields nothing when the catalogue is not an object', () => {
    expect(parseWithEuroWitness('products')).toBeNull();
    expect(parseWithEuroWitness(null)).toBeNull();
  });

  it('yields nothing when the witness is not an object', () => {
    expect(
      parseShopPrices({ catalogue: shopCatalogue, currencyWitness: null }),
    ).toBeNull();
  });

  it('yields nothing when products is not an array', () => {
    expect(
      parseWithEuroWitness({ products: { 'lightit-beginner-set': '195.00' } }),
    ).toBeNull();
  });

  it('yields nothing when a product of the catalogue has no handle', () => {
    const catalogue = buildCatalogue([
      ...shopCatalogueProducts,
      { variants: [{ price: '9.90' }] },
    ]);

    expect(parseWithEuroWitness(catalogue)).toBeNull();
  });

  it('yields nothing when a product of the union has no variants', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', []),
    ]);

    expect(parseWithEuroWitness(catalogue)).toBeNull();
  });

  it('yields nothing when a variant has no price', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      { handle: 'spot-light-black', variants: [{ title: 'Schwarz' }] },
    ]);

    expect(parseWithEuroWitness(catalogue)).toBeNull();
  });

  it('yields nothing when a price is a number', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', [49.9]),
    ]);

    expect(parseWithEuroWitness(catalogue)).toBeNull();
  });

  it.each([
    '49.9',
    '49.900',
    '49',
    '49,90',
    '-49.90',
    '049.90',
    ' 49.90',
    '0.00',
    '10000.01',
    '1e3.00',
  ])('yields nothing for the price text %j', (price) => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', [price]),
    ]);

    expect(parseWithEuroWitness(catalogue)).toBeNull();
  });

  it('parses an amount into integer cents without a float', () => {
    const catalogue = buildCatalogue([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', ['49.90']),
      buildCatalogueProduct('spot-light-white', ['0.10']),
      buildCatalogueProduct('einbaunetzteil-60w', ['10000.00']),
    ]);

    expect(parseWithEuroWitness(catalogue)).toEqual({
      'lightit-beginner-set': 19500,
      'spot-light-black': 4990,
      'spot-light-white': 10,
      'einbaunetzteil-60w': 1000000,
    });
  });
});

const NO_BREAK_SPACE = String.fromCodePoint(0x00a0);

describe('formatEuroCents', () => {
  it.each([
    [19500, `195,00${NO_BREAK_SPACE}€`],
    [4990, `49,90${NO_BREAK_SPACE}€`],
    [5, `0,05${NO_BREAK_SPACE}€`],
    [149000, `1.490,00${NO_BREAK_SPACE}€`],
  ])('formats %i cents as %j', (amountCents, text) => {
    expect(formatEuroCents(amountCents)).toBe(text);
  });
});
