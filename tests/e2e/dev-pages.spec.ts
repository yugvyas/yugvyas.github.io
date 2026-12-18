import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// /dev/fonts is a design aid for picking the typeface. It must never ship.
test('the /dev/fonts page is not in the production build', async ({ request }) => {
  expect(existsSync(join(process.cwd(), 'dist', 'dev'))).toBe(false);
  const response = await request.get('/dev/fonts');
  expect(response.status()).toBe(404);
});
