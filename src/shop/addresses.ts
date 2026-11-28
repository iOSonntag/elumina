export const SHOP_ORIGIN = 'https://www.magneticlight.shop';

const SHOP_LANGUAGE_URL = `${SHOP_ORIGIN}/de`;

export const shopProductHandles = [
  'lightit-beginner-set',
  'spot-light-black',
  'spot-light-white',
  'schiene-schwarz-pro-meter',
  'schiene-weiss-pro-meter',
  'steckdosennetzteil-schwarz-15w',
  'deckennetzteil-weiss-25w',
  'einbaunetzteil-60w',
] as const;

export type ShopProductHandle = (typeof shopProductHandles)[number];

export const BEGINNER_SET_HANDLE =
  'lightit-beginner-set' satisfies ShopProductHandle;

export type ShopPage =
  | 'home'
  | 'contact'
  | 'manual'
  | 'technology'
  | 'museum'
  | 'imprint'
  | 'privacy'
  | 'withdrawal'
  | 'shipping';

const shopPageUrls: Record<ShopPage, string> = {
  home: SHOP_LANGUAGE_URL,
  contact: `${SHOP_LANGUAGE_URL}/pages/contact`,
  manual: `${SHOP_LANGUAGE_URL}/pages/manual`,
  technology: `${SHOP_LANGUAGE_URL}/pages/technik`,
  museum: `${SHOP_LANGUAGE_URL}/pages/museum-schloss-fuerstenberg`,
  imprint: `${SHOP_LANGUAGE_URL}/pages/impressum`,
  privacy: `${SHOP_LANGUAGE_URL}/pages/datenschutz`,
  // The shop serves its withdrawal form from a host of its own.
  withdrawal: 'https://widerruf.magneticlight.shop/index.php',
  shipping: `${SHOP_LANGUAGE_URL}/policies/shipping-policy`,
};

export const buildShopPageUrl = (page: ShopPage): string => {
  return shopPageUrls[page];
};

export const buildProductUrl = (handle: ShopProductHandle): string => {
  return `${SHOP_LANGUAGE_URL}/products/${handle}`;
};

// Names the amount of every product, but no currency.
export const CATALOGUE_DATA_URL = `${SHOP_LANGUAGE_URL}/products.json`;

// Names the currency of the visitor's market beside the amount of its variant.
export const buildProductDataUrl = (handle: ShopProductHandle): string => {
  return `${buildProductUrl(handle)}.json`;
};
