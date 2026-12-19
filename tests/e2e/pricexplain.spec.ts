import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const strings = JSON.parse(
  readFileSync(new URL('../../src/data/projects/pricexplain/dimension_strings.json', import.meta.url), 'utf8'),
) as { listings: { locality: string; steps: unknown[] }[] };

// Task 15: the PriceXplain write-up and its dimension string (spec §7.4, §8, §10).

const PAGE = '/work/pricexplain';
const COMMIT = 'e11234cfa6826e4b0f21a3c593a4b14edd752d06';
const LEAK_COMMIT = '2e718e9d1469ad98810496af0456da34d5c1d4a0';
const SHA = /^https:\/\/github\.com\/yugvyas\/priceXplain\/blob\/[0-9a-f]{40}\//;
const ATTRIBUTION = 'Kaggle ruchi798, CC0; locality coordinates © OpenStreetMap contributors, ODbL';
const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

const piece = (page: Page) => page.locator('[data-dimension]');
const live = (page: Page) => piece(page).locator('.live');
const radios = (page: Page) => live(page).getByRole('radio');
const liveRows = (page: Page) => live(page).locator('.chain > li');
const lastStepPrice = (page: Page) => live(page).locator('.chain > li.step').last().locator('.price');
const fairText = (page: Page) => live(page).locator('.chain > li.fair .price');

test.describe('dimension string', () => {
  test.use({ reducedMotion: 'reduce' });

  test('sits in the recruiter screen, with a labelled picker of all eight listings', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('.recruiter [data-dimension]')).toHaveCount(1);
    await expect(piece(page).locator('.fallback')).toBeHidden();
    await expect(live(page).getByRole('group', { name: /pick a listing/i })).toBeVisible();
    await expect(radios(page)).toHaveCount(8);
    await expect(radios(page).first()).toBeChecked();
    await expect(radios(page).first()).toHaveAccessibleName(
      'Bangalore · Electronic City Phase 2 · 3 BHK · 1,332 sq ft',
    );
  });

  test('the first listing: base, seven factors, fair price, listed against fair', async ({ page }) => {
    await page.goto(PAGE);
    const rows = liveRows(page);
    await expect(rows).toHaveCount(9);
    await expect(rows.first()).toContainText('Base price');
    await expect(rows.first().locator('.price')).toHaveText('₹73.6 lakh');
    await expect(rows.nth(1).locator('.label')).toHaveText('Locality price level');
    await expect(rows.nth(1).locator('.effect')).toHaveText('−12.1%');
    await expect(rows.nth(1).locator('.price')).toHaveText('₹64.7 lakh');
    await expect(rows.nth(3).locator('.effect')).toHaveText('+4.9%');
    await expect(rows.last()).toContainText('Fair asking price');
    await expect(fairText(page)).toHaveText('₹66.7 lakh');
    await expect(live(page).locator('[data-field="summary"]')).toHaveText(
      'Listed ₹48.6 lakh · fair ₹66.7 lakh · listed 27% below fair',
    );
  });

  test('increases and decreases differ by sign, shape and position, not colour alone', async ({ page }) => {
    await page.goto(PAGE);
    const down = liveRows(page).nth(1);
    const up = liveRows(page).nth(3);
    await expect(down).toHaveAttribute('data-dir', 'down');
    await expect(up).toHaveAttribute('data-dir', 'up');
    // A shape: the arrow beside the number points the way the price moves.
    await expect(down.locator('.dir-mark')).toHaveAttribute('data-shape', 'down');
    await expect(up.locator('.dir-mark')).toHaveAttribute('data-shape', 'up');
    // Position: a decrease ends where the price was; an increase starts there.
    const v = (row: typeof up, name: string) =>
      row.locator('.seg').evaluate((el, n) => Number(getComputedStyle(el).getPropertyValue(n)), name);
    const base = await v(liveRows(page).first(), '--frac');
    expect((await v(down, '--start')) + (await v(down, '--frac'))).toBeCloseTo(base, 6);
  });

  test('arrow keys move through the listings, and the numbers change at once', async ({ page }) => {
    await page.goto(PAGE);
    await radios(page).first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(radios(page).nth(1)).toBeChecked();
    await expect(radios(page).nth(1)).toBeFocused();
    await expect(live(page).locator('.listing-name')).toHaveText('Bangalore · Begur · 3 BHK · 1,720 sq ft');
    await expect(liveRows(page).nth(1).locator('.label')).toHaveText('Floor area');
    await expect(liveRows(page).nth(1).locator('.effect')).toHaveText('+49.0%');
    await page.keyboard.press('ArrowLeft');
    await expect(radios(page).first()).toBeChecked();
    await expect(live(page).locator('.listing-name')).toHaveText(
      'Bangalore · Electronic City Phase 2 · 3 BHK · 1,332 sq ft',
    );
  });

  test('for every listing the last step’s price reads exactly as the fair price', async ({ page }) => {
    await page.goto(PAGE);
    const n = strings.listings.length;
    expect(n).toBe(8);
    const seen: string[] = [];
    await radios(page).first().focus();
    for (let i = 0; i < n; i++) {
      if (i > 0) await page.keyboard.press('ArrowRight');
      await expect(radios(page).nth(i)).toBeChecked();
      const l = strings.listings[i];
      await expect(live(page).locator('.listing-name')).toContainText(l.locality);
      await expect(live(page).locator('.chain > li.step')).toHaveCount(l.steps.length);
      const last = squash(await lastStepPrice(page).textContent());
      const fair = squash(await fairText(page).textContent());
      expect(last, l.locality).toBe(fair);
      await expect(live(page).locator('[data-field="summary"]')).toContainText(`fair ${fair}`);
      seen.push(fair);
    }
    expect(seen).toEqual([
      '₹66.7 lakh',
      '₹96.5 lakh',
      '₹29.3 lakh',
      '₹62.8 lakh',
      '₹65.5 lakh',
      '₹39.9 lakh',
      '₹1.79 crore',
      '₹1.20 crore',
    ]);
  });

  test('the live region speaks once, 300 ms after the last change', async ({ page }) => {
    await page.goto(PAGE);
    await page.evaluate(() => {
      const el = document.querySelector('[data-dimension] [data-status]')!;
      const seen: string[] = [];
      (window as unknown as { __said: string[] }).__said = seen;
      new MutationObserver(() => seen.push(el.textContent ?? '')).observe(el, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
    await radios(page).first().focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter(Boolean))).toEqual([]);
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter(Boolean)))
      .toEqual([
        'Chennai, Medavakkam: from a base of ₹73.3 lakh to a fair asking price of ₹29.3 lakh. Listed ₹20.8 lakh, 29% below fair.',
      ]);
  });

  test('says these are 2020 asking prices and credits the data', async ({ page }) => {
    await page.goto(PAGE);
    await expect(piece(page)).toContainText('2020 asking prices, not transaction prices');
    await expect(piece(page)).toContainText(ATTRIBUTION);
    await expect(piece(page)).toContainText('SHAP');
  });

  test('shows where the data came from, linked at the pinned commit', async ({ page }) => {
    await page.goto(PAGE);
    const prov = piece(page).locator('.provenance');
    await expect(prov).toContainText('.venv/bin/python -m scripts.export_portfolio');
    await expect(prov.locator('a')).toHaveAttribute(
      'href',
      `https://github.com/yugvyas/priceXplain/blob/${COMMIT}/reports/portfolio/dimension_strings.json`,
    );
  });

  for (const width of [360, 1440]) {
    test(`no colour-contrast violations at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PAGE);
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(results.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
      expect(results.incomplete.filter((r) => r.id === 'color-contrast')).toEqual([]);
    });
  }

  test('no horizontal scroll at 360px, for every listing', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(PAGE);
    await page.evaluate(() => document.fonts.ready);
    await radios(page).first().focus();
    for (let i = 0; i < 8; i++) {
      if (i > 0) await page.keyboard.press('ArrowRight');
      const { scroll, inner } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
      }));
      expect(scroll).toBeLessThanOrEqual(inner);
    }
  });

  test('with reduced motion the bars change with no transition', async ({ page }) => {
    await page.goto(PAGE);
    const seg = liveRows(page).nth(1).locator('.seg');
    expect(parseFloat(await seg.evaluate((el) => getComputedStyle(el).transitionDuration))).toBeLessThanOrEqual(0.001);
  });
});

test.describe('dimension string motion', () => {
  test('segments move by transform only, in at most 200 ms with ease-out', async ({ page }) => {
    await page.goto(PAGE);
    const seg = liveRows(page).nth(1).locator('.seg');
    const t = await seg.evaluate((el) => {
      const s = getComputedStyle(el);
      return { prop: s.transitionProperty, dur: s.transitionDuration, ease: s.transitionTimingFunction };
    });
    expect(t.prop).toBe('transform');
    expect(parseFloat(t.dur)).toBeLessThanOrEqual(0.2);
    expect(t.ease).toBe('cubic-bezier(0.23, 1, 0.32, 1)');
  });
});

test.describe('dimension string without JavaScript', () => {
  test('renders the first listing’s chain, and the other seven, as plain lists', async ({ browser }) => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(PAGE);
    await expect(live(page)).toBeHidden();
    const fallback = piece(page).locator('.fallback');
    await expect(fallback).toBeVisible();
    const chains = fallback.locator('ol.chain');
    await expect(chains).toHaveCount(8);
    const first = chains.first().locator('> li');
    await expect(first).toHaveCount(9);
    await expect(first.first()).toBeVisible();
    await expect(first.first().locator('.price')).toHaveText('₹73.6 lakh');
    await expect(first.nth(1)).toContainText('Locality price level');
    await expect(first.nth(1)).toContainText('−12.1%');
    await expect(first.last().locator('.price')).toHaveText('₹66.7 lakh');
    await expect(fallback.locator('h3').first()).toHaveText('Bangalore · Electronic City Phase 2 · 3 BHK · 1,332 sq ft');
    await expect(fallback).toContainText('Listed ₹48.6 lakh · fair ₹66.7 lakh · listed 27% below fair');
    await expect(piece(page)).toContainText('2020 asking prices, not transaction prices');
    await page.close();
  });
});

test.describe('dimension string after a client-router visit', () => {
  test('works when reached from the home work list, and after leaving and coming back', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => ((window as unknown as { __same: boolean }).__same = true));
    for (let visit = 0; visit < 2; visit++) {
      await page.locator('#work').getByRole('link', { name: 'PriceXplain', exact: true }).click();
      await expect(page).toHaveURL(/\/work\/pricexplain$/);
      expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
      await expect(piece(page).locator('.fallback')).toBeHidden();
      await radios(page).first().focus();
      await page.keyboard.press('ArrowLeft');
      await expect(radios(page).last()).toBeChecked();
      await expect(fairText(page)).toHaveText('₹1.20 crore');
      await expect(lastStepPrice(page)).toHaveText('₹1.20 crore');
      await page.keyboard.press('ArrowRight');
      await expect(fairText(page)).toHaveText('₹66.7 lakh');
      await page.locator('header').getByRole('link', { name: /Yug Vyas/ }).first().click();
      await expect(page).toHaveURL(/\/$/);
    }
  });
});

test.describe('recruiter screen', () => {
  test.use({ reducedMotion: 'reduce' });

  test('leads with MdAPE and R² on log price, then the deals, each linked to a pinned file', async ({ page }) => {
    await page.goto(PAGE);
    const values = (await page.locator('.recruiter .results .claim').allTextContents()).map(squash);
    expect(values).toEqual(['15.3%', '0.714', '2,158', '1,587']);
    for (const a of await page.locator('.recruiter .results a.claim').all()) {
      expect(await a.getAttribute('href')).toMatch(SHA);
    }
    await expect(page.locator('.recruiter .results')).toContainText(/log price/);
    await expect(page.locator('.recruiter .results')).not.toContainText(/R² \(₹\)|0\.593/);
  });

  test('has no demo link', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('.case-links a')).toHaveText(['Code', 'Write-up']);
    await expect(page.locator('a[href*="streamlit.app"]')).toHaveCount(0);
  });
});

test.describe('the write-up', () => {
  test.use({ reducedMotion: 'reduce' });

  test('never joins the synthetic-data R² to the real-data one, and never claims scraping', async ({ page }) => {
    await page.goto(PAGE);
    const text = squash(await page.locator('body').textContent());
    for (const banned of ['0.97 → 0.71', '0.97→0.71', '0.967 → 0.714', '0.967→0.714', '0.97 to 0.71']) {
      expect(text).not.toContain(banned);
    }
    expect(text.toLowerCase()).not.toContain('web scraping at scale');
    expect(text).not.toMatch(/\bproduction\b/i);
  });

  test('tells the leakage story on the earlier synthetic data, linked to the leakage-fix commit', async ({ page }) => {
    await page.goto(PAGE);
    const w = page.locator('#write-up');
    await expect(w).not.toContainText('Write-up coming soon');
    for (const [text, line] of [
      ['0.967', 42],
      ['0.931', 35],
    ] as const) {
      const a = w.locator('a.claim', { hasText: new RegExp(`^${text.replace('.', '\\.')}$`) }).first();
      await expect(a).toBeVisible();
      expect(await a.getAttribute('href')).toBe(
        `https://github.com/yugvyas/priceXplain/blob/${LEAK_COMMIT}/docs/ML_MODELING.md#L${line}-L${line}`,
      );
    }
    await expect(w).toContainText(/synthetic/);
    await expect(w).toContainText(/different dataset/);
  });

  test('is honest about asking prices, deals and how it was built', async ({ page }) => {
    await page.goto(PAGE);
    const w = page.locator('#write-up');
    await expect(w).toContainText('asking prices');
    await expect(w).toContainText('fair asking price');
    await expect(w).toContainText(/not transaction prices|not what homes sold for/);
    await expect(w).toContainText(/not verified bargains/);
    await expect(w).toContainText(ATTRIBUTION);
    await expect(w).toContainText('AI coding assistant');
  });

  test('every claim in the write-up links to a pinned commit', async ({ page }) => {
    await page.goto(PAGE);
    const claims = await page.locator('#write-up a.claim').all();
    expect(claims.length).toBeGreaterThan(10);
    for (const a of claims) expect(await a.getAttribute('href')).toMatch(SHA);
  });
});
