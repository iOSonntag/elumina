// Cut down from the answers the shop gave on 2026-11-28 to the fields the page reads.

export type ShopAnswer =
  | { kind: 'answer'; status: number; body: unknown }
  | { kind: 'network-failure' };

export type ShopAnswers = {
  catalogue: ShopAnswer;
  currencyWitness: ShopAnswer;
};

const catalogueProductPrices = [
  { handle: 'lightit-beginner-set', price: '195.00' },
  { handle: 'einbaunetzteil-60w', price: '49.90' },
  { handle: 'deckennetzteil-weiss-25w', price: '34.90' },
  { handle: 'steckdosennetzteil-schwarz-15w', price: '29.90' },
  { handle: 'schiene-weiss-pro-meter', price: '14.90' },
  { handle: 'schiene-schwarz-pro-meter', price: '14.90' },
  { handle: 'spot-light-black', price: '49.90' },
  { handle: 'spot-light-white', price: '49.90' },
];

export const buildCatalogueBody = (params: {
  omittedHandle: string | null;
  beginnerSetPrice: string;
}): unknown => {
  const products = catalogueProductPrices
    .filter((product) => product.handle !== params.omittedHandle)
    .map((product) => ({
      handle: product.handle,
      variants: [
        {
          price:
            product.handle === 'lightit-beginner-set'
              ? params.beginnerSetPrice
              : product.price,
        },
      ],
    }));

  return { products: products };
};

export const buildCurrencyWitnessBody = (currency: string): unknown => {
  return {
    product: {
      handle: 'lightit-beginner-set',
      variants: [{ price: '195.00', price_currency: currency }],
    },
  };
};

export const realShopAnswers: ShopAnswers = {
  catalogue: {
    kind: 'answer',
    status: 200,
    body: buildCatalogueBody({
      omittedHandle: null,
      beginnerSetPrice: '195.00',
    }),
  },
  currencyWitness: {
    kind: 'answer',
    status: 200,
    body: buildCurrencyWitnessBody('EUR'),
  },
};
