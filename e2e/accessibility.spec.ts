import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { findSpotInput } from './light-stage';
import { expect, test } from './test';

const readAccessibilityViolations = async (page: Page): Promise<string[]> => {
  const results = await new AxeBuilder({ page: page }).analyze();

  return results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
  );
};

test('an accessibility scan of the whole page reports no violation at rest, with a scene held, and with a question open', async ({
  page,
}) => {
  await page.goto('/');

  expect(await readAccessibilityViolations(page), 'at rest').toEqual([]);

  const gallery = page.locator('#lichtszene light-scene');
  const positionInput = findSpotInput(gallery, 'Galerie', 'position');
  await positionInput.focus();
  await positionInput.press('ArrowRight');
  await expect(gallery).toHaveAttribute('data-state', 'held');

  expect(await readAccessibilityViolations(page), 'with a scene held').toEqual(
    [],
  );

  const question = page.locator('#fragen details').first();
  await question.locator('summary').click();
  await expect(question).toHaveAttribute('open', '');

  expect(
    await readAccessibilityViolations(page),
    'with a question open',
  ).toEqual([]);
});
