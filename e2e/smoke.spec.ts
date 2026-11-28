import { expect, test } from '@playwright/test';

test('the page answers as a German document', async ({ page }) => {
  const response = await page.goto('/');

  expect(response?.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});
