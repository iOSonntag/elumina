import { CATALOGUE_DATA_URL, CURRENCY_WITNESS_DATA_URL } from './addresses';
import { parseShopPrices } from './price';
import type { ShopPrices } from './price';

// Past this bound the reader has long reached the offer; its slots keep their text.
const SHOP_ANSWER_TIMEOUT_MS = 5000;

// Never rejects: a status other than 200, a body that is not JSON, a network
// error, or the timeout is null, which the parser reads as no answer.
const fetchShopAnswerBody = async (
  url: string,
  signal: AbortSignal,
): Promise<unknown> => {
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

    return body;
  } catch {
    return null;
  }
};

// Never rejects.
export const fetchShopPrices = async (): Promise<ShopPrices | null> => {
  const signal = AbortSignal.timeout(SHOP_ANSWER_TIMEOUT_MS);
  const [catalogue, currencyWitness] = await Promise.all([
    fetchShopAnswerBody(CATALOGUE_DATA_URL, signal),
    fetchShopAnswerBody(CURRENCY_WITNESS_DATA_URL, signal),
  ]);

  return parseShopPrices({
    catalogue: catalogue,
    currencyWitness: currencyWitness,
  });
};
