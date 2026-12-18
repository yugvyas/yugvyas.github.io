import { test, expect } from '@playwright/test';

test('home returns 200 and declares lang="en"', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
