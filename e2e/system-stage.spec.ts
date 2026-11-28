import type { Locator, Page } from '@playwright/test';

import { sectionIds } from '../src/content/anchors';
import { scrollToCoverProgress } from './scrolling';
import { expect, test } from './test';

const presenceProperties = ['--rail-laid', '--spot-seated', '--light-on'];

const readPresences = async (stage: Locator): Promise<number[]> => {
  return await stage.evaluate((element, properties) => {
    const style = getComputedStyle(element);

    return properties.map((property) =>
      Number(style.getPropertyValue(property)),
    );
  }, presenceProperties);
};

const supportsScrollTimelines = async (page: Page): Promise<boolean> => {
  return await page.evaluate(() =>
    CSS.supports('animation-timeline', 'view()'),
  );
};

test('where the engine supports animation-timeline the system stage assembles by scroll: not yet in the middle of its block, whole past it', async ({
  page,
}) => {
  await page.goto('/');
  test.skip(
    !(await supportsScrollTimelines(page)),
    'this engine lacks animation-timeline, so the stage does not assemble by scroll',
  );
  const assembly = page.locator(`#${sectionIds.systemSteps} .assembly`);
  const stage = page.locator(`#${sectionIds.systemSteps} .stage`);

  await scrollToCoverProgress(assembly, 0.5);
  await expect
    .poll(async () => Math.min(...(await readPresences(stage))))
    .toBeLessThan(1);

  await scrollToCoverProgress(assembly, 1);
  await expect.poll(() => readPresences(stage)).toEqual([1, 1, 1]);
});

test('where the engine lacks animation-timeline the system stage stands assembled in the middle of its block', async ({
  page,
}) => {
  await page.goto('/');
  test.skip(
    await supportsScrollTimelines(page),
    'this engine supports animation-timeline, so the stage assembles by scroll instead',
  );
  const assembly = page.locator(`#${sectionIds.systemSteps} .assembly`);

  await scrollToCoverProgress(assembly, 0.5);

  expect(
    await readPresences(page.locator(`#${sectionIds.systemSteps} .stage`)),
  ).toEqual([1, 1, 1]);
});
