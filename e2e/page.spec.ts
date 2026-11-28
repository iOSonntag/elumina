import type { Page } from '@playwright/test';

import { CATALOGUE_DATA_URL } from '../src/shop/addresses';
import {
  dragByPixels,
  findSpot,
  findSpotInput,
  scrollToCoverProgress,
  scrollToY,
} from './light-stage';
import { CURRENCY_WITNESS_URL, expect, test } from './test';

const sectionIds = [
  'start',
  'licht',
  'lichtszene',
  'museum',
  'zuhause',
  'aufnahmen',
  'system',
  'set',
  'fragen',
  'planung',
];

const scrollFromTopToBottom = async (page: Page): Promise<void> => {
  const viewportHeight = page.viewportSize()?.height ?? 720;
  const pageHeight = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );

  for (let scrollY = 0; scrollY <= pageHeight; scrollY += viewportHeight / 2) {
    await scrollToY(page, scrollY);
  }

  await scrollToY(page, pageHeight);
};

test('the page answers as a German document with one h1, one main, and a section for each anchor', async ({
  page,
}) => {
  const response = await page.goto('/');

  expect(response?.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('main')).toHaveCount(1);

  for (const sectionId of sectionIds) {
    await expect(page.locator(`main section#${sectionId}`)).toHaveCount(1);
  }
});

test('every link of the page that points into the page finds its target', async ({
  page,
}) => {
  await page.goto('/');
  const fragments = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? ''),
    );

  expect(fragments.length).toBeGreaterThan(0);

  for (const fragment of fragments) {
    await expect(
      page.locator(`[id="${fragment.slice(1)}"]`),
      `the target of ${fragment}`,
    ).toHaveCount(1);
  }
});

test('the page logs no console error and no violation of the content security policy while it loads, scrolls, and a scene is used', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    consoleErrors.push(error.message);
  });
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { securityPolicyViolations: violations });
    document.addEventListener('securitypolicyviolation', (event) => {
      violations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });

  await page.goto('/');
  await scrollFromTopToBottom(page);
  const gallery = page.locator('#lichtszene light-scene');
  await scrollToCoverProgress(gallery, 0.3);
  const positionInput = findSpotInput(gallery, 'Galerie', 'position');
  await positionInput.focus();
  await positionInput.press('ArrowLeft');
  await dragByPixels({
    page: page,
    handle: findSpot(gallery, 'Galerie').locator('.light-stage-aim'),
    deltaXPixels: -40,
    deltaYPixels: 20,
  });
  await expect(
    page.locator('[data-shop-price-state="found"]').first(),
  ).toBeAttached();

  const violations = await page.evaluate((): unknown =>
    Reflect.get(window, 'securityPolicyViolations'),
  );
  expect(violations).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test.describe('on a phone 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('nothing overflows sideways, at the top and at the bottom of the page', async ({
    page,
  }) => {
    const readSidewaysOverflowPixels = async (): Promise<number> => {
      return await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
    };
    await page.goto('/');

    expect(await readSidewaysOverflowPixels()).toBe(0);

    await scrollFromTopToBottom(page);

    expect(await readSidewaysOverflowPixels()).toBe(0);
  });
});

test('until the offer nears the viewport no request leaves the site, then exactly the two reads of the shop leave, without credentials and without a referrer', async ({
  page,
  context,
  shopRequests,
}) => {
  await context.addCookies([
    {
      name: 'shop_session',
      value: 'reader',
      domain: 'www.magneticlight.shop',
      path: '/',
      secure: true,
      sameSite: 'None',
    },
  ]);
  await page.goto('/');
  const offerTop = await page
    .locator('#set')
    .evaluate((offer) => offer.getBoundingClientRect().top + window.scrollY);
  const viewportHeight = page.viewportSize()?.height ?? 720;
  const farFromOfferY = offerTop - viewportHeight - 900;

  for (
    let scrollY = 0;
    scrollY <= farFromOfferY;
    scrollY += viewportHeight / 2
  ) {
    await scrollToY(page, scrollY);
  }

  await page.waitForLoadState('networkidle');

  expect(shopRequests).toEqual([]);

  await page.locator('#set').scrollIntoViewIfNeeded();
  await expect.poll(() => shopRequests.length).toBe(2);

  expect(shopRequests.map((request) => request.url()).toSorted()).toEqual(
    [CATALOGUE_DATA_URL, CURRENCY_WITNESS_URL].toSorted(),
  );

  for (const request of shopRequests) {
    const headers = await request.allHeaders();
    // WebKit shows a routed request without its cookie; there a read with credentials fails its CORS
    // check against the open header, which the wait for a found price below catches.
    expect(
      headers.cookie,
      `the cookie sent to ${request.url()}`,
    ).toBeUndefined();
    expect(
      headers.referer,
      `the referrer sent to ${request.url()}`,
    ).toBeUndefined();
  }

  await expect(
    page.locator('[data-shop-price-state="found"]').first(),
  ).toBeAttached();
  expect(shopRequests).toHaveLength(2);
});

test('the museum video does not play by itself, shows its poster, has controls, and carries no audio track', async ({
  page,
}) => {
  await page.goto('/');
  const video = page.locator('#museum video');
  await video.scrollIntoViewIfNeeded();
  const state = await video.evaluate((element: HTMLVideoElement) => ({
    autoplay: element.autoplay,
    paused: element.paused,
    controls: element.controls,
    poster: element.poster,
    source: element.currentSrc || element.src,
  }));

  expect(state.autoplay).toBe(false);
  expect(state.paused).toBe(true);
  expect(state.controls).toBe(true);
  const poster = await page.request.get(state.poster);
  expect(poster.ok()).toBe(true);
  expect(poster.headers()['content-type']).toMatch(/^image\//);

  const movie = await page.request.get(state.source);
  expect(movie.ok()).toBe(true);
  expect(readTrackHandlerTypes(await movie.body())).toEqual(['vide']);
});

// Each track of an MP4 names its kind in the handler box: four bytes after its version, flags, and
// pre-defined field, `vide` for a picture and `soun` for sound.
const readTrackHandlerTypes = (movie: Buffer): string[] => {
  const handlerTypes: string[] = [];
  let index = movie.indexOf('hdlr');

  while (index !== -1) {
    const handlerType = movie.toString('latin1', index + 12, index + 16);

    if (handlerType === 'vide' || handlerType === 'soun') {
      handlerTypes.push(handlerType);
    }

    index = movie.indexOf('hdlr', index + 4);
  }

  return handlerTypes;
};
