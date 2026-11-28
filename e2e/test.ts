import { expect, test as base } from '@playwright/test';
import type { Request, Route } from '@playwright/test';

import {
  CATALOGUE_DATA_URL,
  CURRENCY_WITNESS_DATA_URL,
} from '../src/shop/addresses';
import { realShopAnswers } from './shop-answers';
import type { ShopAnswer, ShopAnswers } from './shop-answers';

export const fulfillShopAnswer = async (
  route: Route,
  answer: ShopAnswer,
): Promise<void> => {
  if (answer.kind === 'network-failure') {
    await route.abort('failed');

    return;
  }

  await route.fulfill({
    status: answer.status,
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(answer.body),
  });
};

type ShopFixtures = {
  shopAnswers: ShopAnswers;
  shopRequests: Request[];
};

export const test = base.extend<ShopFixtures>({
  shopAnswers: [realShopAnswers, { option: true }],
  // Runs for every test: it serves the two reads of the shop, and aborts every other request that
  // would leave the machine and fails the test that sent one.
  shopRequests: [
    async ({ context, baseURL, shopAnswers }, use) => {
      const previewHost = new URL(baseURL ?? '').host;
      const foreignRequestUrls: string[] = [];
      const shopRequests: Request[] = [];
      await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        const leavesTheMachine =
          url.protocol === 'http:' || url.protocol === 'https:';

        if (!leavesTheMachine || url.host === previewHost) {
          await route.fallback();

          return;
        }

        foreignRequestUrls.push(route.request().url());
        await route.abort('blockedbyclient');
      });
      // A route registered later takes precedence, so the shop is served before the guard sees it.
      await context.route(CATALOGUE_DATA_URL, async (route) => {
        shopRequests.push(route.request());
        await fulfillShopAnswer(route, shopAnswers.catalogue);
      });
      await context.route(CURRENCY_WITNESS_DATA_URL, async (route) => {
        shopRequests.push(route.request());
        await fulfillShopAnswer(route, shopAnswers.currencyWitness);
      });

      await use(shopRequests);

      expect(
        foreignRequestUrls,
        'requests that left for another host than the preview server',
      ).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
