import { describe, expect, it } from 'vitest';

import { formatEuroCents, parseShopPrices } from './price';
import {
  buildCatalogueBody,
  buildCatalogueProduct,
  buildCurrencyWitnessBody,
  euroWitnessBody,
  realCatalogueBody,
  realCatalogueProducts,
} from './shop-answer-fixtures';

const parseWithEuroWitness = (
  catalogue: unknown,
): ReturnType<typeof parseShopPrices> => {
  return parseShopPrices({
    catalogue: catalogue,
    currencyWitness: euroWitnessBody,
  });
};

const unreadableWitnesses: { name: string; witness: unknown }[] = [
  {
    name: 'the witness names another currency',
    witness: buildCurrencyWitnessBody({
      handle: 'lightit-beginner-set',
      price: '195.00',
      currency: 'CHF',
    }),
  },
  {
    name: 'the witness names no currency',
    witness: buildCurrencyWitnessBody({
      handle: 'lightit-beginner-set',
      price: '195.00',
      currency: null,
    }),
  },
  {
    name: 'the witness names another product',
    witness: buildCurrencyWitnessBody({
      handle: 'spot-light-black',
      price: '195.00',
      currency: 'EUR',
    }),
  },
  {
    name: 'the two amounts of the Beginner Set differ',
    witness: buildCurrencyWitnessBody({
      handle: 'lightit-beginner-set',
      price: '189.00',
      currency: 'EUR',
    }),
  },
  { name: 'the witness is not an object', witness: null },
];

const unreadablePrices: unknown[] = [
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
  49.9,
];

const unreadableCatalogues: { name: string; catalogue: unknown }[] = [
  {
    name: 'the catalogue lacks the Beginner Set it is held by',
    catalogue: buildCatalogueBody([
      buildCatalogueProduct('spot-light-black', ['49.90']),
    ]),
  },
  { name: 'the catalogue is the text "products"', catalogue: 'products' },
  { name: 'the catalogue is null', catalogue: null },
  {
    name: 'products is not an array',
    catalogue: { products: { 'lightit-beginner-set': '195.00' } },
  },
  {
    name: 'a product of the catalogue has no handle',
    catalogue: buildCatalogueBody([
      ...realCatalogueProducts,
      { variants: [{ price: '9.90' }] },
    ]),
  },
  {
    name: 'a product of the union has no variants',
    catalogue: buildCatalogueBody([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', []),
    ]),
  },
  {
    name: 'a variant has no price',
    catalogue: buildCatalogueBody([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      { handle: 'spot-light-black', variants: [{ title: 'Schwarz' }] },
    ]),
  },
  ...unreadablePrices.map((price) => {
    return {
      name: `one price is ${JSON.stringify(price)}`,
      catalogue: buildCatalogueBody([
        buildCatalogueProduct('lightit-beginner-set', ['195.00']),
        buildCatalogueProduct('spot-light-black', [price]),
      ]),
    };
  }),
];

describe('parseShopPrices', () => {
  it('reads the eight prices of the shop from the real pair of answers', () => {
    expect(parseWithEuroWitness(realCatalogueBody)).toEqual({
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

  it.each(unreadableWitnesses)('yields nothing when $name', (entry) => {
    expect(
      parseShopPrices({
        catalogue: realCatalogueBody,
        currencyWitness: entry.witness,
      }),
    ).toBeNull();
  });

  it.each(unreadableCatalogues)('yields nothing when $name', (entry) => {
    expect(parseWithEuroWitness(entry.catalogue)).toBeNull();
  });

  it('yields the other prices when the catalogue lacks one product', () => {
    const catalogue = buildCatalogueBody([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', ['49.90']),
    ]);

    expect(parseWithEuroWitness(catalogue)).toEqual({
      'lightit-beginner-set': 19500,
      'spot-light-black': 4990,
    });
  });

  it('ignores a product outside the union, whatever its variants hold', () => {
    const catalogue = buildCatalogueBody([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      { handle: 'gutschein', variants: 'none' },
    ]);

    expect(parseWithEuroWitness(catalogue)).toEqual({
      'lightit-beginner-set': 19500,
    });
  });

  it('leaves out a product whose variants differ in price, and keeps the others', () => {
    const catalogue = buildCatalogueBody([
      buildCatalogueProduct('lightit-beginner-set', ['195.00']),
      buildCatalogueProduct('spot-light-black', ['49.90', '54.90']),
      buildCatalogueProduct('spot-light-white', ['49.90', '49.90']),
    ]);

    expect(parseWithEuroWitness(catalogue)).toEqual({
      'lightit-beginner-set': 19500,
      'spot-light-white': 4990,
    });
  });

  it('parses an amount into integer cents without a float', () => {
    const catalogue = buildCatalogueBody([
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
