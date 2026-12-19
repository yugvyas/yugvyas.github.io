import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Task 13: the FinRAG-Guard write-up and its claim inspector (spec §7.4, §8, §10).

const URL = '/work/finrag-guard';
const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

const inspector = (page: Page) => page.locator('[data-inspector]');
const chips = (page: Page) => inspector(page).locator('[data-set]:not([hidden]) .chip');
const panel = (page: Page) => inspector(page).locator('.panel');
const injectedToggle = (page: Page) => inspector(page).getByRole('button', { name: /Injected test/ });
const modelToggle = (page: Page) => inspector(page).getByRole('button', { name: 'Offline answer' });

async function openContradicted(page: Page) {
  await injectedToggle(page).click();
  await chips(page).first().click();
  await expect(panel(page)).toContainText('Contradicted');
}

test.describe('claim inspector', () => {
  test.use({ reducedMotion: 'reduce' });

  test('sits in the recruiter screen and shows the question', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.recruiter [data-inspector]')).toHaveCount(1);
    await expect(inspector(page).locator('.question')).toContainText("How big were Sam's Club U.S. sales in FY2025?");
    await expect(chips(page)).toHaveCount(3);
    // The no-JS list is replaced once the script runs.
    await expect(inspector(page).locator('.fallback')).toBeHidden();
  });

  test('Tab reaches the first chip; Enter opens its evidence; the focus ring is visible', async ({ page }) => {
    await page.goto(URL);
    const first = chips(page).first();
    let reached = false;
    for (let i = 0; i < 80 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => !!document.activeElement?.classList.contains('chip'));
    }
    expect(reached).toBe(true);
    await expect(first).toBeFocused();

    const ring = await first.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), color: s.outlineColor };
    });
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThanOrEqual(2);
    expect(ring.color).toBe('rgb(42, 53, 130)'); // var(--focus) on paper: navy

    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await expect(panel(page)).toBeVisible();
    await expect(panel(page)).toContainText('Supported');
    await expect(panel(page)).toContainText('net sales of $90.2 billion');
    await expect(panel(page)).toContainText('WMT');
    await expect(panel(page)).toContainText('FY2025');
    await expect(panel(page)).toContainText('Business');
    expect(await first.getAttribute('aria-controls')).toBe(await panel(page).getAttribute('id'));

    // Space opens the next one, and only one chip is expanded at a time.
    await page.keyboard.press('Tab');
    await expect(chips(page).nth(1)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(chips(page).nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await expect(panel(page)).toContainText('MD&A');
  });

  test('each chip’s accessible name includes its verdict', async ({ page }) => {
    await page.goto(URL);
    for (const chip of await chips(page).all()) await expect(chip).toHaveAccessibleName(/Supported/);
    await injectedToggle(page).click();
    await expect(chips(page).first()).toHaveAccessibleName(/Contradicted/);
    await expect(chips(page).nth(1)).toHaveAccessibleName(/Supported/);
  });

  test('the panel shows the verdict, the risk as a number and a bar, the evidence and the source', async ({ page }) => {
    await page.goto(URL);
    await chips(page).first().click();
    const p = panel(page);
    await expect(p.locator('.risk-value')).toHaveText('0.08');
    const fill = p.locator('.risk .fill');
    await expect(fill).toHaveCount(1);
    expect(await fill.evaluate((el) => getComputedStyle(el).getPropertyValue('--risk').trim())).toBe('0.076');
    await expect(p.locator('blockquote')).toContainText("Sam's Club U.S. had net sales of $90.2 billion");
    // The risk is explained as a score, not a probability.
    await expect(inspector(page)).toContainText('not a probability');
  });

  test('the toggle switches to the injected test, labelled honestly, and keeps focus on itself', async ({ page }) => {
    await page.goto(URL);
    await expect(modelToggle(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(injectedToggle(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(injectedToggle(page)).toHaveAccessibleName('Injected test: one figure changed on purpose');

    await injectedToggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(injectedToggle(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(modelToggle(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(injectedToggle(page)).toBeFocused();

    const changed = chips(page).first();
    await expect(changed).toContainText('Contradicted');
    await expect(changed).toContainText('$74.1 billion');
    await changed.click();
    await expect(panel(page)).toContainText('Contradicted');
    await expect(panel(page).locator('.figures')).toContainText('$74.1 billion');
    await expect(panel(page).locator('.figures')).toContainText('$90.2 billion');
    await expect(panel(page).locator('.risk-value')).toHaveText('0.82');

    // Back to the model's answer: the same claim, now supported.
    await modelToggle(page).click();
    await expect(chips(page).first()).toContainText('Supported');
    await expect(panel(page)).toContainText('Supported');
    await expect(panel(page).locator('.figures')).toHaveCount(0);
  });

  test('says plainly that the answer is quoted by the offline mode, and what the injected test shows', async ({
    page,
  }) => {
    await page.goto(URL);
    await expect(inspector(page).getByRole('heading', { level: 2 })).toHaveText('See the checker work');
    const intro = inspector(page).locator('.intro');
    await expect(intro).toContainText('offline mode, which quotes the filings directly');
    await expect(intro).toContainText('every sentence matches its evidence');
    await expect(intro).toContainText('injected test');
    await expect(inspector(page)).not.toContainText(/model’s answer|model's answer|real answer/i);
    // The write-up's Method section names the inspector, not "above".
    await expect(page.locator('#write-up')).toContainText('See the checker work');
  });

  test('the live region is cleared before each announcement, so a repeat is read again', async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => {
      const el = document.querySelector('[data-inspector] [data-status]')!;
      const seen: string[] = [];
      (window as unknown as { __said: string[] }).__said = seen;
      new MutationObserver(() => seen.push(el.textContent ?? '')).observe(el, { childList: true, characterData: true, subtree: true });
    });
    const chip = chips(page).first();
    await chip.click(); // open
    await chip.click(); // close
    await chip.click(); // the same claim again
    await expect(chip).toHaveAttribute('aria-expanded', 'true');
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter(Boolean).length))
      .toBe(3);
    const said = await page.evaluate(() => (window as unknown as { __said: string[] }).__said);
    const spoken = said.filter(Boolean);
    expect(spoken[0]).toBe(spoken[2]);
    expect(spoken[0]).toMatch(/^Offline answer, claim 1: Supported, risk 0\.08\.$/);
    // Every announcement follows an empty region (it starts empty).
    expect(said.length).toBe(5);
    said.forEach((t, i) => t && i > 0 && expect(said[i - 1], said.join(' | ')).toBe(''));
  });

  test('shows where the data came from, linked at the pinned commit', async ({ page }) => {
    await page.goto(URL);
    const prov = inspector(page).locator('.provenance');
    await expect(prov).toContainText('scripts/export_portfolio.py');
    await expect(prov).toContainText('2026-12-18');
    await expect(prov.locator('a')).toHaveAttribute(
      'href',
      'https://github.com/yugvyas/FinRAG-Guard/blob/2b0f2ac03c7fe6d70a790b76a6c9dad3ffa657d7/docs/portfolio/checked_answer.json',
    );
  });

  for (const width of [360, 1440]) {
    test(`no colour-contrast violations at ${width}px with a contradicted claim open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(URL);
      await page.evaluate(() => document.fonts.ready);
      await openContradicted(page);
      const results = await new AxeBuilder({ page }).include('[data-inspector]').withRules(['color-contrast']).analyze();
      expect(results.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
      expect(results.incomplete.filter((r) => r.id === 'color-contrast')).toEqual([]);
      const checked = (results.passes.find((p) => p.id === 'color-contrast')?.nodes ?? []).length;
      expect(checked).toBeGreaterThan(8);
    });
  }

  test('no horizontal scroll at 360px with the panel open', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(URL);
    await page.evaluate(() => document.fonts.ready);
    await openContradicted(page);
    const { scroll, inner } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(inner);
  });

  test('with reduced motion the panel opens with no animation', async ({ page }) => {
    await page.goto(URL);
    await chips(page).first().click();
    expect(await panel(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  });
});

test.describe('claim inspector motion', () => {
  test('the panel rises in at most 8px over about 200 ms, opacity and transform only', async ({ page }) => {
    await page.goto(URL);
    await chips(page).first().click();
    const anims = await panel(page).evaluate((el) =>
      el.getAnimations({ subtree: true }).map((a) => {
        const effect = a.effect as KeyframeEffect;
        return {
          duration: Number(effect.getTiming().duration),
          props: [...new Set(effect.getKeyframes().flatMap((k) => Object.keys(k)))].filter(
            (k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k),
          ),
          transforms: effect.getKeyframes().map((k) => String(k.transform ?? '')),
        };
      }),
    );
    expect(anims.length).toBeGreaterThan(0);
    for (const a of anims) {
      expect(a.duration).toBeGreaterThanOrEqual(150);
      expect(a.duration).toBeLessThanOrEqual(250);
      for (const p of a.props) expect(['opacity', 'transform']).toContain(p);
      for (const t of a.transforms) {
        const px = Number(t.match(/(-?[\d.]+)px/)?.[1] ?? 0);
        expect(Math.abs(px)).toBeLessThanOrEqual(8);
      }
    }
  });
});

test.describe('claim inspector without JavaScript', () => {
  test('lists every claim of both answers with its verdict, risk and evidence', async ({ browser }) => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(URL);
    const fallback = inspector(page).locator('.fallback');
    await expect(fallback).toBeVisible();
    await expect(inspector(page).locator('.live')).toBeHidden();
    const items = fallback.locator('details');
    await expect(items).toHaveCount(6);
    const summaries = (await items.locator('summary').allTextContents()).map(squash);
    expect(summaries.filter((s) => s.includes('Supported'))).toHaveLength(5);
    expect(summaries.filter((s) => s.includes('Contradicted'))).toHaveLength(1);
    await expect(fallback).toContainText('Offline answer');
    await expect(fallback).toContainText('Injected test: one figure changed on purpose');
    // Expanding a claim shows its risk and evidence.
    const contradicted = items.filter({ hasText: 'Contradicted' });
    await contradicted.locator('summary').click();
    await expect(contradicted).toContainText('0.82');
    await expect(contradicted.locator('blockquote')).toBeVisible();
    await expect(contradicted).toContainText('$90.2 billion');
    await page.close();
  });
});

test.describe('the write-up', () => {
  test.use({ reducedMotion: 'reduce' });

  test('says "synthetic benchmark" next to 0.93, and states the 49% false-flag weakness', async ({ page }) => {
    await page.goto(URL);
    const writeUp = page.locator('#write-up');
    const f1 = writeUp.locator('a.claim', { hasText: /^0\.93$/ });
    expect(await f1.count()).toBeGreaterThan(0);
    for (const link of await f1.all()) {
      const context = squash(await link.evaluate((el) => el.closest('p, li, td, tr')?.textContent ?? ''));
      expect(context).toContain('synthetic benchmark');
    }
    const ff = writeUp.locator('a.claim', { hasText: /^49%$/ });
    expect(await ff.count()).toBeGreaterThan(0);
    const ffContext = squash(await ff.first().evaluate((el) => el.closest('p, li, td, tr')?.textContent ?? ''));
    expect(ffContext).toMatch(/correct claims/);
    await expect(writeUp).toContainText('0.92');
    await expect(writeUp).toContainText('13,247');
    await expect(writeUp).not.toContainText('433');
    await expect(writeUp).not.toContainText(/production/i);
  });

  test('every number in the write-up that is a claim links to a pinned commit', async ({ page }) => {
    await page.goto(URL);
    for (const a of await page.locator('#write-up a.claim').all()) {
      expect(await a.getAttribute('href')).toMatch(/^https:\/\/github\.com\/yugvyas\/FinRAG-Guard\/blob\/[0-9a-f]{40}\//);
    }
  });

  test('nothing in the write-up body animates', async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto(URL);
    await page.locator('#write-up').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    expect(await page.locator('#write-up').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await page.close();
  });
});

test.describe('claim inspector after a client-router visit', () => {
  test('works when reached from the home work list, and after leaving and coming back', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => ((window as unknown as { __same: boolean }).__same = true));
    for (let visit = 0; visit < 2; visit++) {
      await page.locator('#work').getByRole('link', { name: 'FinRAG-Guard', exact: true }).click();
      await expect(page).toHaveURL(/\/work\/finrag-guard$/);
      expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
      await expect(inspector(page).locator('.fallback')).toBeHidden();
      await injectedToggle(page).click();
      await expect(injectedToggle(page)).toHaveAttribute('aria-pressed', 'true');
      await chips(page).first().click();
      await expect(chips(page).first()).toHaveAttribute('aria-expanded', 'true');
      await expect(panel(page).locator('.figures')).toContainText('$90.2 billion');
      // Clicking again closes it: one handler per chip, not one per visit.
      await chips(page).first().click();
      await expect(chips(page).first()).toHaveAttribute('aria-expanded', 'false');
      await page.locator('header').getByRole('link', { name: /Yug Vyas/ }).first().click();
      await expect(page).toHaveURL(/\/$/);
    }
  });
});
