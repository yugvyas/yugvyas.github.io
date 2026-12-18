import { test, expect } from '@playwright/test';

test.describe('status strip', () => {
  test('shows name, primary nav, Vadodara clock and availability', async ({ page }) => {
    await page.goto('/');
    const strip = page.getByRole('banner');
    await expect(strip).toContainText('Yug Vyas');
    await expect(strip).toContainText('Data science & ML');
    const nav = strip.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/#work');
    await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    await expect(nav.getByRole('link', { name: 'Résumé' })).toHaveAttribute('href', '/resume.pdf');
    await expect(strip).toContainText(/Vadodara · \d{2}:\d{2} IST/);
    await expect(strip).toContainText('Open to Summer 2027 internships');
    await expect(strip.locator('.dot')).toHaveAttribute('aria-hidden', 'true');
  });

  test('the clock is rendered into the HTML at build, before any script runs', async ({ request }) => {
    const html = await (await request.get('/')).text();
    expect(html).toMatch(/<time[^>]*datetime="\d{2}:\d{2}"[^>]*>\d{2}:\d{2}<\/time>/);
  });

  test('the clock shows India time, ticks each minute, and keeps ticking after a view transition', async ({
    page,
  }) => {
    // 08:30:10 UTC is 14:00:10 in India (UTC+5:30).
    await page.clock.install({ time: new Date('2026-12-18T08:30:10Z') });
    await page.goto('/');
    const clock = page.locator('.strip time');
    await expect(clock).toHaveText('14:00');
    await expect(clock).toHaveAttribute('datetime', '14:00');

    await page.clock.runFor(60_000);
    await expect(clock).toHaveText('14:01');

    // Navigate with the client router (no full reload) and check the new strip's clock is live.
    await page.evaluate(() => ((window as unknown as { __sameDocument: boolean }).__sameDocument = true));
    const swapped = page.evaluate(
      () => new Promise<void>((resolve) => document.addEventListener('astro:after-swap', () => resolve(), { once: true })),
    );
    await page.getByRole('banner').getByRole('link', { name: 'Yug Vyas' }).click();
    await page.clock.runFor(2_000);
    await swapped;
    expect(await page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument)).toBe(true);

    await page.clock.runFor(60_000);
    await expect(clock).toHaveText('14:02');
  });

  for (const width of [360, 768, 1024, 1440]) {
    test(`at ${width}px: no horizontal scroll, and no strip item or menu link split or clipped`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);

      const items = page.locator('.strip-inner > *, .strip nav a');
      await expect(items).toHaveCount(7); // four strip items + three menu links
      for (let i = 0; i < 7; i++) {
        const item = items.nth(i);
        // Count distinct line tops across the item's text (not its boxes, whose
        // padding for tap targets would skew the tops).
        const { lines, clipped } = await item.evaluate((el) => {
          const tops: number[] = [];
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent?.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const rect of range.getClientRects()) {
              if (!tops.some((top) => Math.abs(top - rect.top) < 3)) tops.push(rect.top);
            }
          }
          return { lines: tops.length, clipped: el.scrollWidth > el.clientWidth + 1 };
        });
        const label = await item.innerText();
        expect(lines, label).toBe(1);
        expect(clipped, label).toBe(false);
      }
    });
  }

  test('menu links are at least 24px tall to tap', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    const links = page.locator('.strip nav a');
    await expect(links).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const box = await links.nth(i).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(24);
    }
  });
});
