import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Task 14: the Veridyx write-up and its review-desk slider (spec §7.4, §8, §10).

const URL = '/work/veridyx';
const SHA = /^https:\/\/github\.com\/yugvyas\/veridyx\/blob\/[0-9a-f]{40}\//;
const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

const desk = (page: Page) => page.locator('[data-desk]');
const slider = (page: Page) => desk(page).getByRole('slider');
const field = (page: Page, name: string) => desk(page).locator(`.readout [data-field="${name}"]`);

async function readout(page: Page) {
  const out: Record<string, string> = {};
  for (const f of ['flagged', 'caught', 'missed', 'falseAlarms', 'precision', 'recall']) {
    out[f] = squash(await field(page, f).textContent());
  }
  return out;
}

test.describe('review desk', () => {
  test.use({ reducedMotion: 'reduce' });

  test('sits in the recruiter screen, labelled, starting at the deployed 50 a day', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.recruiter [data-desk]')).toHaveCount(1);
    await expect(desk(page).locator('.fallback')).toBeHidden();
    const s = slider(page);
    await expect(s).toHaveAccessibleName(/reviews a day/i);
    await expect(s).toHaveAttribute('min', '0');
    await expect(s).toHaveAttribute('max', '6');
    await expect(s).toHaveAttribute('step', '1');
    await expect(s).toHaveValue('2');
    await expect(s).toHaveAttribute('aria-valuetext', '50 reviews a day: 34 flagged, 34 caught');
    await expect(desk(page).locator('.ticks li')).toHaveCount(7);
    await expect(desk(page)).toContainText('50 reviews a day: the rule the deployed model uses');
  });

  test('at 50 a day: 34 flagged, 0 false alarms, 100% precision', async ({ page }) => {
    await page.goto(URL);
    expect(await readout(page)).toEqual({
      flagged: '34',
      caught: '34',
      missed: '99',
      falseAlarms: '0',
      precision: '100%',
      recall: '26%',
    });
  });

  test('arrow keys reach all seven stops, and Home and End jump to the ends', async ({ page }) => {
    await page.goto(URL);
    const s = slider(page);
    await s.focus();
    await page.keyboard.press('Home');
    await expect(s).toHaveValue('0');
    await expect(s).toHaveAttribute('aria-valuetext', '10 reviews a day: 10 flagged, 10 caught');
    const seen: string[] = [squash(await field(page, 'flagged').textContent())];
    for (let i = 1; i <= 6; i++) {
      await page.keyboard.press('ArrowRight');
      await expect(s).toHaveValue(String(i));
      seen.push(squash(await field(page, 'flagged').textContent()));
    }
    expect(seen).toEqual(['10', '25', '34', '100', '199', '500', '801']);
    await expect(s).toHaveAttribute('aria-valuetext', 'Minimum expected cost: 801 flagged, 130 caught');
    expect(await readout(page)).toMatchObject({ flagged: '801', falseAlarms: '671', precision: '16%' });
    await expect(desk(page).locator('.stop-name')).toHaveText('Minimum expected cost');
    await page.keyboard.press('ArrowLeft');
    await expect(s).toHaveValue('5');
    await page.keyboard.press('End');
    await expect(s).toHaveValue('6');
  });

  test('the bar shows caught, missed and false alarms, labelled in words', async ({ page }) => {
    await page.goto(URL);
    const legend = desk(page).locator('.legend');
    for (const word of ['Caught', 'Missed', 'False alarms']) await expect(legend).toContainText(word);
    const scale = (seg: string) =>
      desk(page)
        .locator(`.bar [data-seg="${seg}"]`)
        .evaluate((el) => getComputedStyle(el).getPropertyValue('--frac').trim());
    // 34 caught of 133 fakes, no false alarms.
    expect(Number(await scale('caught'))).toBeCloseTo(34 / 133, 4);
    expect(Number(await scale('falseAlarms'))).toBe(0);
    await slider(page).focus();
    await page.keyboard.press('End');
    expect(Number(await scale('falseAlarms'))).toBeCloseTo(671 / 804, 4);
  });

  test('the live region speaks once, 300 ms after the last change', async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => {
      const el = document.querySelector('[data-desk] [data-status]')!;
      const seen: string[] = [];
      (window as unknown as { __said: string[] }).__said = seen;
      new MutationObserver(() => seen.push(el.textContent ?? '')).observe(el, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
    await slider(page).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter(Boolean))).toEqual([]);
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter(Boolean)))
      .toEqual(['500 reviews a day: 500 flagged, 119 caught, 14 missed, 381 false alarms. Precision 24%, recall 89%.']);
  });

  test('explains the one-posting gap to the deployed model and the cost framing', async ({ page }) => {
    await page.goto(URL);
    const notes = desk(page).locator('.notes');
    await expect(notes).toContainText('validation');
    await expect(notes).toContainText('33');
    await expect(notes).toContainText('34');
    await expect(desk(page)).toContainText('200 times');
  });

  test('shows where the data came from, linked at the pinned commit', async ({ page }) => {
    await page.goto(URL);
    const prov = desk(page).locator('.provenance');
    await expect(prov).toContainText('reports/threshold_capacity.json as committed');
    await expect(prov.locator('a')).toHaveAttribute(
      'href',
      'https://github.com/yugvyas/veridyx/blob/ca92da825ba556075fd2ac273a5b0257e3bbe1e9/reports/threshold_capacity.json',
    );
  });

  for (const width of [360, 1440]) {
    test(`no colour-contrast violations at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(URL);
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(results.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
      expect(results.incomplete.filter((r) => r.id === 'color-contrast')).toEqual([]);
    });
  }

  test('no horizontal scroll at 360px, at either end of the slider', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(URL);
    await page.evaluate(() => document.fonts.ready);
    for (const key of ['Home', 'End']) {
      await slider(page).focus();
      await page.keyboard.press(key);
      const { scroll, inner } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
      }));
      expect(scroll).toBeLessThanOrEqual(inner);
    }
  });

  test('with reduced motion the bar changes with no transition', async ({ page }) => {
    await page.goto(URL);
    const seg = desk(page).locator('.bar [data-seg="caught"]');
    // The site-wide reduced-motion rule leaves a 0.01 ms transition at most: instant.
    expect(parseFloat(await seg.evaluate((el) => getComputedStyle(el).transitionDuration))).toBeLessThanOrEqual(0.001);
  });
});

test.describe('review desk motion', () => {
  test('bar segments move by transform only, in at most 200 ms with ease-out', async ({ page }) => {
    await page.goto(URL);
    const seg = desk(page).locator('.bar [data-seg="caught"]');
    const t = await seg.evaluate((el) => {
      const s = getComputedStyle(el);
      return { prop: s.transitionProperty, dur: s.transitionDuration, ease: s.transitionTimingFunction };
    });
    expect(t.prop).toBe('transform');
    expect(parseFloat(t.dur)).toBeLessThanOrEqual(0.2);
    expect(t.ease).toBe('cubic-bezier(0.23, 1, 0.32, 1)');
  });
});

test.describe('review desk without JavaScript', () => {
  test('shows a table of all seven rows instead of the slider', async ({ browser }) => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(URL);
    const table = desk(page).locator('.fallback table');
    await expect(table).toBeVisible();
    await expect(desk(page).locator('.live')).toBeHidden();
    const rows = table.locator('tbody tr');
    await expect(rows).toHaveCount(7);
    const at50 = squash(await rows.nth(2).textContent());
    expect(at50).toContain('50 reviews a day');
    expect(at50).toContain('deployed');
    expect((await rows.nth(2).locator('td').allTextContents()).map(squash)).toEqual(['34', '34', '99', '0', '100%', '26%']);
    expect((await rows.nth(6).locator('td').allTextContents()).map(squash)).toEqual([
      '801',
      '130',
      '3',
      '671',
      '16%',
      '98%',
    ]);
    await expect(rows.nth(6).locator('th')).toContainText('Minimum expected cost');
    await page.close();
  });
});

test.describe('recruiter screen', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the deployed result: 33 caught, 0 false alarms, 100% precision, linked to deployment.json', async ({ page }) => {
    await page.goto(URL);
    const results = page.locator('.recruiter .results');
    for (const [text, label] of [
      ['33', /caught/],
      ['0', /false alarms/],
      ['100%', /precision/],
    ] as const) {
      const item = results.locator('li').filter({ has: page.locator('.claim', { hasText: new RegExp(`^${text}$`) }) });
      await expect(item).toHaveCount(1);
      await expect(item.locator('.result-label')).toContainText(label);
      const href = await item.locator('a.claim').getAttribute('href');
      expect(href).toMatch(SHA);
      expect(href).toMatch(/\/artifacts\/deployment\.json$/);
    }
  });
});

test.describe('the write-up', () => {
  test.use({ reducedMotion: 'reduce' });

  test('tells the leakage story and says the deployed model misses most fakes', async ({ page }) => {
    await page.goto(URL);
    const w = page.locator('#write-up');
    await expect(w).not.toContainText('Write-up coming soon');
    await expect(w.locator('a.claim', { hasText: /^0\.84$/ }).first()).toBeVisible();
    await expect(w.locator('a.claim', { hasText: /^0\.77$/ }).first()).toBeVisible();
    await expect(w.locator('a.claim', { hasText: /^24\.8%$/ }).first()).toBeVisible();
    await expect(w).toContainText(/misses most/);
    await expect(w).toContainText('AI coding assistant');
    await expect(w).not.toContainText(/production|caught real fraud|selected/i);
    await expect(w.locator('a[href="/work/quantyx"]').first()).toBeVisible();
    // No demo link until launch.
    await expect(page.locator('a[href*="streamlit.app"]')).toHaveCount(0);
  });

  test('every claim in the write-up links to a pinned commit', async ({ page }) => {
    await page.goto(URL);
    const claims = await page.locator('#write-up a.claim').all();
    expect(claims.length).toBeGreaterThan(10);
    for (const a of claims) expect(await a.getAttribute('href')).toMatch(SHA);
  });

  test('the charts state their takeaway and draw from the committed reports', async ({ page }) => {
    await page.goto(URL);
    const figs = page.locator('#write-up figure.chart');
    expect(await figs.count()).toBeGreaterThanOrEqual(2);
    for (const fig of await figs.all()) {
      await expect(fig.locator('figcaption')).not.toBeEmpty();
      const plot = fig.locator('[role="img"]');
      await expect(plot).toHaveCount(1);
      const name = await plot.getAttribute('aria-label');
      expect(name?.length ?? 0).toBeGreaterThan(30);
      expect(name).not.toMatch(/^chart$/i);
      expect(await fig.locator('.provenance a').getAttribute('href')).toMatch(SHA);
    }
  });
});

test.describe('review desk after a client-router visit', () => {
  test('works when reached from the home work list, and after leaving and coming back', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => ((window as unknown as { __same: boolean }).__same = true));
    for (let visit = 0; visit < 2; visit++) {
      await page.locator('#work').getByRole('link', { name: 'Veridyx', exact: true }).click();
      await expect(page).toHaveURL(/\/work\/veridyx$/);
      expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
      await expect(desk(page).locator('.fallback')).toBeHidden();
      await slider(page).focus();
      await page.keyboard.press('End');
      await expect(field(page, 'flagged')).toHaveText('801');
      await page.keyboard.press('Home');
      await expect(field(page, 'flagged')).toHaveText('10');
      await expect(slider(page)).toHaveAttribute('aria-valuetext', '10 reviews a day: 10 flagged, 10 caught');
      await page.locator('header').getByRole('link', { name: /Yug Vyas/ }).first().click();
      await expect(page).toHaveURL(/\/$/);
    }
  });
});
