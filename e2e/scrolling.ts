import type { Locator, Page } from '@playwright/test';

// An observer of intersections sees a new place, and a script reads an answer, only once a frame is
// rendered after it; the second frame is the first that follows the one in which the change landed.
export const waitForRenderedFrames = async (page: Page): Promise<void> => {
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
};

export const scrollToY = async (page: Page, scrollY: number): Promise<void> => {
  await page.evaluate((y) => {
    window.scrollTo({ top: y, behavior: 'instant' });
  }, scrollY);
  await waitForRenderedFrames(page);
};

// Half a viewport per step, so every part of the page passes through the viewport on the way.
export const scrollDownByHalfViewports = async (
  page: Page,
  untilY: number,
): Promise<void> => {
  const viewportHeight = await page.evaluate(() => window.innerHeight);

  for (let scrollY = 0; scrollY <= untilY; scrollY += viewportHeight / 2) {
    await scrollToY(page, scrollY);
  }
};

// Cover progress 0 is the top of the element at the bottom of the viewport, 1 its bottom at the top.
// It waits for no frame, because a page without JavaScript renders none to a script of the spec.
export const scrollToCoverProgress = async (
  element: Locator,
  progress: number,
): Promise<void> => {
  await element.evaluate((target, coverProgress) => {
    const box = target.getBoundingClientRect();
    const elementTop = box.top + window.scrollY;
    const coverStart = elementTop - window.innerHeight;
    const coverLength = window.innerHeight + box.height;
    window.scrollTo({
      top: coverStart + coverLength * coverProgress,
      behavior: 'instant',
    });
  }, progress);
};
