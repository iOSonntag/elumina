import type { Locator, Page, Request } from '@playwright/test';

import {
  buildCatalogueBody,
  buildCurrencyWitnessBody,
  realShopAnswers,
} from './shop-answers';
import type { ShopAnswers } from './shop-answers';
import { CURRENCY_WITNESS_URL, expect, fulfillShopAnswer, test } from './test';

const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

const formatEuro = (amount: string): string => {
  return `${amount}${NO_BREAK_SPACE}€`;
};

const expectedPriceTexts = [
  { handle: 'lightit-beginner-set', text: formatEuro('195,00') },
  { handle: 'spot-light-black', text: formatEuro('49,90') },
  { handle: 'spot-light-white', text: formatEuro('49,90') },
  { handle: 'schiene-schwarz-pro-meter', text: formatEuro('14,90') },
  { handle: 'schiene-weiss-pro-meter', text: formatEuro('14,90') },
  { handle: 'steckdosennetzteil-schwarz-15w', text: formatEuro('29,90') },
  { handle: 'deckennetzteil-weiss-25w', text: formatEuro('34,90') },
  { handle: 'einbaunetzteil-60w', text: formatEuro('49,90') },
];

const findPriceSlot = (page: Page, handle: string): Locator => {
  return page.locator(`[data-shop-price-handle="${handle}"]`);
};

const expectSlotShowsPrice = async (
  page: Page,
  handle: string,
  text: string,
): Promise<void> => {
  const slot = findPriceSlot(page, handle);
  await expect(slot).toHaveAttribute('data-shop-price-state', 'found');
  await expect(slot.locator('[data-shop-price-amount]')).toHaveText(text);
  await expect(slot.locator('.found')).toBeVisible();
  await expect(slot.locator('.found')).toContainText(
    'inkl. MwSt., zzgl. Versand',
  );
  await expect(slot.getByText('Preis im Shop')).toBeHidden();
};

const expectSlotKeepsItsText = async (
  page: Page,
  handle: string,
): Promise<void> => {
  const slot = findPriceSlot(page, handle);
  await expect(slot).toHaveAttribute('data-shop-price-state', 'missing');
  await expect(slot.getByText('Preis im Shop')).toBeVisible();
  await expect(slot.locator('.found')).toBeHidden();
};

const scrollOfferIntoView = async (page: Page): Promise<void> => {
  await page.locator('#set').scrollIntoViewIfNeeded();
};

// A failed reading leaves no mark on the page, so the spec waits until both answers arrived and the page
// had two frames to read them.
const waitUntilShopAnswersAreRead = async (
  page: Page,
  shopRequests: Request[],
): Promise<void> => {
  await expect.poll(() => shopRequests.length).toBe(2);
  await Promise.all(shopRequests.map((request) => request.response()));
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
};

test('with the real pair of answers every slot shows its price in the German form beside the note', async ({
  page,
}) => {
  await page.goto('/');
  await scrollOfferIntoView(page);

  for (const expected of expectedPriceTexts) {
    await expectSlotShowsPrice(page, expected.handle, expected.text);
  }

  await expect(page.locator('[data-shop-price-handle]')).toHaveCount(
    expectedPriceTexts.length,
  );
});

// Each answer but the one at fault is readable, so only the check of that fault keeps the prices away.
const unreadableAnswerCases: { name: string; shopAnswers: ShopAnswers }[] = [
  {
    name: 'the catalogue answers 429',
    shopAnswers: {
      catalogue: {
        kind: 'answer',
        status: 429,
        body: buildCatalogueBody({
          omittedHandle: null,
          beginnerSetPrice: '195.00',
        }),
      },
      currencyWitness: realShopAnswers.currencyWitness,
    },
  },
  {
    name: 'the currency witness fails on the network',
    shopAnswers: {
      catalogue: realShopAnswers.catalogue,
      currencyWitness: { kind: 'network-failure' },
    },
  },
  {
    name: 'the witness names another currency',
    shopAnswers: {
      catalogue: realShopAnswers.catalogue,
      currencyWitness: {
        kind: 'answer',
        status: 200,
        body: buildCurrencyWitnessBody('CHF'),
      },
    },
  },
  {
    name: 'the two amounts of the Beginner Set differ',
    shopAnswers: {
      catalogue: {
        kind: 'answer',
        status: 200,
        body: buildCatalogueBody({
          omittedHandle: null,
          beginnerSetPrice: '189.00',
        }),
      },
      currencyWitness: realShopAnswers.currencyWitness,
    },
  },
  {
    name: 'the catalogue has a changed shape',
    shopAnswers: {
      catalogue: {
        kind: 'answer',
        status: 200,
        body: {
          products: [
            { handle: 'lightit-beginner-set', variants: [{ price: 195 }] },
          ],
        },
      },
      currencyWitness: realShopAnswers.currencyWitness,
    },
  },
];

for (const unreadableAnswerCase of unreadableAnswerCases) {
  test.describe(() => {
    test.use({ shopAnswers: unreadableAnswerCase.shopAnswers });

    test(`when ${unreadableAnswerCase.name} every slot keeps its text and no price appears`, async ({
      page,
      shopRequests,
    }) => {
      await page.goto('/');
      await scrollOfferIntoView(page);
      await waitUntilShopAnswersAreRead(page, shopRequests);

      for (const expected of expectedPriceTexts) {
        await expectSlotKeepsItsText(page, expected.handle);
      }
    });
  });
}

test.describe(() => {
  test.use({
    shopAnswers: {
      catalogue: {
        kind: 'answer',
        status: 200,
        body: buildCatalogueBody({
          omittedHandle: 'spot-light-white',
          beginnerSetPrice: '195.00',
        }),
      },
      currencyWitness: realShopAnswers.currencyWitness,
    },
  });

  test('when the catalogue lacks one product its slot keeps its text and the others show their prices', async ({
    page,
  }) => {
    await page.goto('/');
    await scrollOfferIntoView(page);

    for (const expected of expectedPriceTexts) {
      if (expected.handle === 'spot-light-white') {
        continue;
      }

      await expectSlotShowsPrice(page, expected.handle, expected.text);
    }

    await expectSlotKeepsItsText(page, 'spot-light-white');
  });
});

test('nothing moves when the prices arrive: the slots and the block below the offer keep their boxes', async ({
  page,
  shopRequests,
}) => {
  let releaseAnswers: () => void = () => undefined;
  const answersReleased = new Promise<void>((resolve) => {
    releaseAnswers = resolve;
  });
  await page.route(CURRENCY_WITNESS_URL, async (route) => {
    await answersReleased;
    await fulfillShopAnswer(route, realShopAnswers.currencyWitness);
  });
  await page.goto('/');
  await scrollOfferIntoView(page);
  await expect.poll(() => shopRequests.length).toBe(1);
  const measuredElements = [
    ...expectedPriceTexts.map((expected) =>
      findPriceSlot(page, expected.handle),
    ),
    page.locator('#fragen'),
  ];
  const boxesBefore = await Promise.all(
    measuredElements.map((element) => element.boundingBox()),
  );

  releaseAnswers();
  await expect(findPriceSlot(page, 'lightit-beginner-set')).toHaveAttribute(
    'data-shop-price-state',
    'found',
  );
  const boxesAfter = await Promise.all(
    measuredElements.map((element) => element.boundingBox()),
  );

  // Chromium reshapes the text of a slot within a 64th of a pixel, which no reader sees as a move.
  for (const [index, boxBefore] of boxesBefore.entries()) {
    const boxAfter = boxesAfter[index];
    expect(boxBefore).not.toBeNull();
    expect(boxAfter).not.toBeNull();

    if (boxBefore === null || boxAfter === undefined || boxAfter === null) {
      continue;
    }

    expect(boxAfter.x).toBeCloseTo(boxBefore.x, 0);
    expect(boxAfter.y).toBeCloseTo(boxBefore.y, 0);
    expect(boxAfter.width).toBeCloseTo(boxBefore.width, 0);
    expect(boxAfter.height).toBeCloseTo(boxBefore.height, 0);
  }
});
