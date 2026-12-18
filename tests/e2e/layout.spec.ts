import { test, expect } from '@playwright/test';

test.describe('base layout', () => {
  test('head has title, description, viewport and a preloaded text font', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Yug Vyas/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      'content',
      'width=device-width, initial-scale=1',
    );
    const preload = page.locator('link[rel="preload"][as="font"]');
    await expect(preload).toHaveCount(1);
    await expect(preload).toHaveAttribute('type', 'font/woff2');
    await expect(preload).toHaveAttribute('crossorigin', '');
  });

  test('text is set in the token fonts, and they load', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    // Astro's Fonts API gives each family a hashed name, e.g. "Geist-177a…".
    const families = await page.evaluate(() => ({
      body: getComputedStyle(document.body).fontFamily,
      strip: getComputedStyle(document.querySelector('.strip')!).fontFamily,
      loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
    }));
    expect(families.body).toMatch(/^"?Geist-/);
    expect(families.strip).toMatch(/^"?Geist Mono-/);
    expect(families.loaded.some((f) => /^"?Geist-/.test(f))).toBe(true);
    expect(families.loaded.some((f) => /^"?Geist Mono-/.test(f))).toBe(true);
  });

  test('body copy is 17–18px with a line height of about 1.55', async ({ page }) => {
    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const { size, leading } = await page.evaluate(() => {
        const s = getComputedStyle(document.body);
        return { size: parseFloat(s.fontSize), leading: parseFloat(s.lineHeight) / parseFloat(s.fontSize) };
      });
      expect(size).toBeGreaterThanOrEqual(17);
      expect(size).toBeLessThanOrEqual(18);
      expect(leading).toBeCloseTo(1.55, 2);
    }
  });

  test('skip link is the first focusable element and moves focus to main', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    // Visible focus style: a real outline, not "none".
    const outline = await skip.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
  });

  test('links in the strip and footer show a visible focus outline from the keyboard', async ({ page }) => {
    await page.goto('/');
    const expected = await page.locator('header a, footer a').count();
    expect(expected).toBeGreaterThan(0);
    const seen: string[] = [];
    for (let i = 0; i < 100 && seen.length < expected; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const s = getComputedStyle(el);
        return {
          inChrome: !!el.closest('header, footer'),
          label: el.textContent?.trim() ?? '',
          style: s.outlineStyle,
          width: parseFloat(s.outlineWidth),
        };
      });
      if (!info.inChrome) continue;
      expect(info.style, info.label).not.toBe('none');
      expect(info.width, info.label).toBeGreaterThanOrEqual(2);
      seen.push(info.label);
    }
    expect(seen).toHaveLength(expected);
  });

  test('footer carries contact links and the sourcing note', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'vyasyug1@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:vyasyug1@gmail.com',
    );
    await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/yugvyas',
    );
    await expect(footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/yug-vyas-052b43324/',
    );
    await expect(footer.getByRole('link', { name: 'Résumé' })).toHaveAttribute('href', '/resume.pdf');
    await expect(footer).toContainText('Every number links to the file it comes from.');
  });

  test('uses Astro view transitions', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="astro-view-transitions-enabled"]')).toHaveCount(1);
  });

  test('the live dot pulses, and stops under reduced motion', async ({ page }) => {
    const dotIsAnimating = async () => {
      // Give a near-zero-length animation a couple of frames to finish.
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      return page
        .locator('.strip .dot')
        .evaluate((el) => el.getAnimations({ subtree: true }).some((a) => a.playState === 'running'));
    };

    await page.goto('/');
    expect(await dotIsAnimating()).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    expect(await dotIsAnimating()).toBe(false);
  });
});
