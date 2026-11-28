import {
  BEGINNER_SET_HANDLE,
  buildProductDataUrl,
  CATALOGUE_DATA_URL,
} from './addresses';
import { parseShopPrices } from './price';
import type { ShopPrices } from './price';

// Past this bound the reader has long reached the offer; its slots keep their text.
const SHOP_ANSWER_TIMEOUT_MS = 5000;

type ShopAnswer = { body: unknown };

// Never rejects: a status other than 200, a body that is not JSON, a network
// error, or the timeout is null.
const fetchShopAnswer = async (
  url: string,
  signal: AbortSignal,
): Promise<ShopAnswer | null> => {
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: signal,
    });

    if (response.status !== 200) {
      return null;
    }

    const body: unknown = await response.json();

    return { body: body };
  } catch {
    return null;
  }
};

// Never rejects.
export const readShopPrices = async (): Promise<ShopPrices | null> => {
  const signal = AbortSignal.timeout(SHOP_ANSWER_TIMEOUT_MS);
  const [catalogue, currencyWitness] = await Promise.all([
    fetchShopAnswer(CATALOGUE_DATA_URL, signal),
    fetchShopAnswer(buildProductDataUrl(BEGINNER_SET_HANDLE), signal),
  ]);

  if (catalogue === null || currencyWitness === null) {
    return null;
  }

  return parseShopPrices({
    catalogue: catalogue.body,
    currencyWitness: currencyWitness.body,
  });
};
